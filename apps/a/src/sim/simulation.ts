import {
  DT,
  GOAL_WIDTH,
  HALF_L,
  MAX_ACCEL,
  MAX_SPEED,
  MIN_SEP,
  N_PLAYERS,
  PENALTY_DEPTH,
  PENALTY_WIDTH,
  PITCH_L,
  PITCH_W,
  TEAM_SIZE,
  teamOf,
} from './constants';
import { FORMATIONS, kickoffQ, Role, type FormationName } from './formations';
import { isOffsidePosition, judgeOffence, offsideLineQ, progress, secondLastOpponentQ, worldX } from './offside';
import { hashSeed, mulberry32 } from './rng';

export interface MatchConfig {
  seed: string | number;
  home: FormationName;
  away: FormationName;
}

export type EventType = 'kickoff' | 'shot' | 'save' | 'goal' | 'offside-position' | 'offence' | 'out' | 'turnover';

export interface MatchEvent {
  step: number;
  type: EventType;
  team: 0 | 1;
  /** Player index, or -1 when not applicable. */
  player: number;
  players?: number[];
  text: string;
}

const N = N_PLAYERS;

// ---- Layout of the single Float64Array that holds ALL mutable simulation state -------------
// One flat buffer => snapshot() is a slice(), restore() is a set(), hash() is a single pass.
const PLAYER_FIELDS = ['px', 'py', 'vx', 'vy', 'dist', 'top', 'skill', 'lock', 'mark', 'markX', 'markY', 'noise'] as const;
type PlayerField = (typeof PLAYER_FIELDS)[number];

const SCALARS = [
  'step', 'rng', 'bx', 'by', 'bvx', 'bvy', 'box', 'boy', 'owner', 'possTeam', 'restartTeam', 'lastTouchTeam',
  'nextDecision', 'passActive', 'passPasser', 'passIntended', 'passTeam', 'markExpire',
  'offStep', 'offPlayer', 'offTeam', 'possSteps0', 'possSteps1', 'goals0', 'goals1',
  'att0', 'att1', 'comp0', 'comp1', 'shots0', 'shots1', 'offPos0', 'offPos1', 'offences0', 'offences1',
  'shotActive', 'shotTeam', 'noiseNext', 'corrections', 'goalStep', 'passTx', 'passTy',
] as const;
type Scalar = (typeof SCALARS)[number];
const SC = Object.fromEntries(SCALARS.map((k, i) => [k, i])) as Record<Scalar, number>;
const FIELD_OFFSET = Object.fromEntries(PLAYER_FIELDS.map((k, i) => [k, i * N])) as Record<PlayerField, number>;
const SCALAR_BASE = PLAYER_FIELDS.length * N;
const BUFFER_LEN = SCALAR_BASE + SCALARS.length;

// ---- Tunables (SI units) ----------------------------------------------------------------------
const A_ARRIVE = 2.5; // m/s² used for the arrival speed profile (below MAX_ACCEL)
const A_PAIR = 3.0; // m/s² braking budget for the relative closing speed of two players
const A_WALL = 2.0;
const A_HARD = 3.4; // m/s² braking assumed by the hard safety constraints (< MAX_ACCEL)
const S_HARD = 1.25; // m, hard separation margin used by those constraints
const HARD_RANGE = 14;
const S_EFF = 1.5; // players brake to stop at this distance, leaving 0.5 m margin to MIN_SEP
const SOFT_SEP = 3.0;
const NEIGHBOUR_RANGE = 30;
const EDGE = 0.5; // inset from the touchlines that players steer within
const BOX_Q = PENALTY_DEPTH - 0.5;
const BOX_Y0 = (PITCH_W - PENALTY_WIDTH) / 2 + 0.5;
const BOX_Y1 = (PITCH_W + PENALTY_WIDTH) / 2 - 0.5;
const BALL_DECEL = 1.3;
const CONTROL_R = 1.3;
const GK_CONTROL_R = 2.0;
const GK_DIVE_R = 3.2; // reach of a diving goalkeeper against a shot
const CARRY_OFFSET = 0.55;
const TACKLE_R = 1.9;
const TACKLE_P = 0.4 * DT; // per opponent, per step (before skill scaling)
const PASS_AWARENESS = 0.93; // chance a passer avoids a teammate in an offside position
const MARK_STEPS = 120; // offside-position marks are shown for 2 s

const GOAL_Y0 = (PITCH_W - GOAL_WIDTH) / 2;
const GOAL_Y1 = (PITCH_W + GOAL_WIDTH) / 2;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export const playerNumber = (i: number) => (i % TEAM_SIZE) + 1;

export class Simulation {
  readonly config: MatchConfig;
  private buf = new Float64Array(BUFFER_LEN);
  readonly px = this.view('px');
  readonly py = this.view('py');
  readonly vx = this.view('vx');
  readonly vy = this.view('vy');
  readonly dist = this.view('dist');
  private top = this.view('top');
  private skill = this.view('skill');
  private lock = this.view('lock');
  readonly mark = this.view('mark');
  private markX = this.view('markX');
  private markY = this.view('markY');
  private noise = this.view('noise');
  private sc = this.buf.subarray(SCALAR_BASE);

  // Static, config-derived data (not part of the snapshot)
  readonly role = new Uint8Array(N);
  private baseQ = new Float64Array(N);
  private baseY = new Float64Array(N);
  private minX = new Float64Array(N);
  private maxX = new Float64Array(N);
  private minY = new Float64Array(N);
  private maxY = new Float64Array(N);
  // Per-player angular rates (rad/s) and phases of the off-ball "shape breathing" drift.
  private wobRx = new Float64Array(N);
  private wobRy = new Float64Array(N);
  private wobPx = new Float64Array(N);
  private wobPy = new Float64Array(N);

  // Scratch (recomputed every step)
  private tx = new Float64Array(N);
  private ty = new Float64Array(N);
  private inten = new Float64Array(N);
  private assigned = new Uint8Array(N);
  private secondLast = new Float64Array(2);
  private oppXs = new Float64Array(TEAM_SIZE);

  // Render-only previous state for interpolation
  readonly prevPx = new Float64Array(N);
  readonly prevPy = new Float64Array(N);
  prevBx = 0;
  prevBy = 0;
  private teleported = false;

  private pending: MatchEvent[] = [];

  constructor(config: MatchConfig) {
    this.config = config;
    this.initStatics();
    this.initState();
    this.syncPrev();
  }

  private view(f: PlayerField): Float64Array {
    return this.buf.subarray(FIELD_OFFSET[f], FIELD_OFFSET[f] + N);
  }

  // ---- public state accessors ------------------------------------------------------------------
  get step(): number { return this.sc[SC.step]; }
  get time(): number { return this.sc[SC.step] * DT; }
  get ballX(): number { return this.sc[SC.bx]; }
  get ballY(): number { return this.sc[SC.by]; }
  get ballOwner(): number { return this.sc[SC.owner]; }
  get possessionTeam(): 0 | 1 { return this.sc[SC.possTeam] as 0 | 1; }
  get corrections(): number { return this.sc[SC.corrections]; }
  get lastOffence(): { step: number; player: number; team: 0 | 1 } | null {
    return this.sc[SC.offStep] < 0 ? null : { step: this.sc[SC.offStep], player: this.sc[SC.offPlayer], team: this.sc[SC.offTeam] as 0 | 1 };
  }
  get lastGoalStep(): number { return this.sc[SC.goalStep]; }

  /** True if player i carries an offside-position mark from the most recent pass (shown for 2 s). */
  isMarkedOffsidePosition(i: number): boolean {
    return this.mark[i] === 1 && this.sc[SC.step] <= this.sc[SC.markExpire];
  }

  stats() {
    const sc = this.sc;
    const p0 = sc[SC.possSteps0];
    const p1 = sc[SC.possSteps1];
    const total = p0 + p1;
    // Integer percentages that always sum to exactly 100 (away = 100 - home).
    const home = total === 0 ? 50 : Math.round((100 * p0) / total);
    return {
      possession: { home, away: 100 - home, homeSteps: p0, awaySteps: p1 },
      goals: [sc[SC.goals0], sc[SC.goals1]] as [number, number],
      passes: [sc[SC.att0], sc[SC.att1]] as [number, number],
      completed: [sc[SC.comp0], sc[SC.comp1]] as [number, number],
      shots: [sc[SC.shots0], sc[SC.shots1]] as [number, number],
      offsidePositions: [sc[SC.offPos0], sc[SC.offPos1]] as [number, number],
      offences: [sc[SC.offences0], sc[SC.offences1]] as [number, number],
    };
  }

  /** Live offside line for a team's attack, in world x (metres). Never in the team's own half. */
  offsideLineX(team: 0 | 1): number {
    const ballQ = progress(team, this.sc[SC.bx]);
    return worldX(team, offsideLineQ(ballQ, this.secondLastQ(team)));
  }

  /** Hash of the entire simulation state: equal hashes <=> identical simulation. */
  hash(): string {
    const u = new Uint32Array(this.buf.buffer, this.buf.byteOffset, this.buf.length * 2);
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < u.length; i++) {
      h1 = Math.imul(h1 ^ u[i], 16777619) >>> 0;
      h2 = Math.imul(h2 ^ (u[i] + i), 2246822519) >>> 0;
    }
    return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  }

  snapshot(): Float64Array { return this.buf.slice(); }

  restore(snap: Float64Array): void {
    this.buf.set(snap);
    this.pending.length = 0;
    this.syncPrev();
  }

  drainEvents(): MatchEvent[] {
    const e = this.pending;
    this.pending = [];
    return e;
  }

  /** Interpolated positions for rendering; alpha in [0,1] between the previous and current step. */
  interpolate(alpha: number, outX: Float64Array, outY: Float64Array): { bx: number; by: number } {
    for (let i = 0; i < N; i++) {
      outX[i] = this.prevPx[i] + (this.px[i] - this.prevPx[i]) * alpha;
      outY[i] = this.prevPy[i] + (this.py[i] - this.prevPy[i]) * alpha;
    }
    const a = this.teleported ? 1 : alpha;
    return { bx: this.prevBx + (this.sc[SC.bx] - this.prevBx) * a, by: this.prevBy + (this.sc[SC.by] - this.prevBy) * a };
  }

  // ---- initialisation --------------------------------------------------------------------------
  private initStatics() {
    const forms = [FORMATIONS[this.config.home], FORMATIONS[this.config.away]];
    for (let i = 0; i < N; i++) {
      const t = teamOf(i);
      const slot = forms[t][i % TEAM_SIZE];
      this.role[i] = slot.role;
      this.baseQ[i] = slot.q;
      this.baseY[i] = t === 0 ? slot.y : PITCH_W - slot.y;
      this.wobRx[i] = 0.30 + 0.11 * ((i * 7) % 5);
      this.wobRy[i] = 0.22 + 0.09 * ((i * 3) % 7);
      this.wobPx[i] = i * 1.37;
      this.wobPy[i] = i * 2.11 + 0.5;
      if (slot.role === Role.GK) {
        this.minX[i] = t === 0 ? EDGE : PITCH_L - BOX_Q;
        this.maxX[i] = t === 0 ? BOX_Q : PITCH_L - EDGE;
        this.minY[i] = BOX_Y0;
        this.maxY[i] = BOX_Y1;
      } else {
        this.minX[i] = EDGE;
        this.maxX[i] = PITCH_L - EDGE;
        this.minY[i] = EDGE;
        this.maxY[i] = PITCH_W - EDGE;
      }
    }
  }

  private initState() {
    const sc = this.sc;
    sc[SC.rng] = hashSeed(this.config.seed);
    const forms = [FORMATIONS[this.config.home], FORMATIONS[this.config.away]];
    for (let i = 0; i < N; i++) {
      const t = teamOf(i);
      const slot = forms[t][i % TEAM_SIZE];
      const q = kickoffQ(slot);
      this.px[i] = worldX(t, q);
      this.py[i] = this.baseY[i];
      this.top[i] = this.role[i] === Role.GK ? 6.2 + this.rand() * 1.2 : 7.4 + this.rand() * 1.5; // <= 8.9 < MAX_SPEED
      this.skill[i] = 0.6 + this.rand() * 0.4;
      this.noise[i] = -3.5 + this.rand() * 5;
    }
    // Home centre-forward takes the kick-off from the centre spot.
    const taker = 9;
    this.px[taker] = HALF_L;
    this.py[taker] = PITCH_W / 2;
    sc[SC.bx] = HALF_L;
    sc[SC.by] = PITCH_W / 2;
    sc[SC.owner] = taker;
    sc[SC.possTeam] = 0;
    sc[SC.restartTeam] = -1;
    sc[SC.lastTouchTeam] = 0;
    sc[SC.nextDecision] = 60;
    sc[SC.passActive] = 0;
    sc[SC.passPasser] = -1;
    sc[SC.passIntended] = -1;
    sc[SC.offStep] = -1;
    sc[SC.offPlayer] = -1;
    sc[SC.goalStep] = -1;
    sc[SC.noiseNext] = 90;
    this.pending.push({ step: 0, type: 'kickoff', team: 0, player: taker, text: 'Kick-off' });
  }

  private syncPrev() {
    this.prevPx.set(this.px);
    this.prevPy.set(this.py);
    this.prevBx = this.sc[SC.bx];
    this.prevBy = this.sc[SC.by];
    this.teleported = false;
  }

  // ---- RNG (state lives in the snapshot buffer) -----------------------------------------------
  private rand(): number {
    const [v, s] = mulberry32(this.sc[SC.rng]);
    this.sc[SC.rng] = s;
    return v;
  }
  private gauss(): number { return (this.rand() + this.rand() + this.rand() - 1.5) * 2; }

  // ---- one fixed 1/60 s step -------------------------------------------------------------------
  stepOnce(): void {
    const sc = this.sc;
    this.prevPx.set(this.px);
    this.prevPy.set(this.py);
    this.prevBx = sc[SC.bx];
    this.prevBy = sc[SC.by];
    this.teleported = false;

    sc[SC.step] += 1;
    if (sc[SC.step] >= sc[SC.noiseNext]) this.updateNoise();
    this.computeTargets();
    this.movePlayers();
    this.updateBall();
    sc[SC.possSteps0 + sc[SC.possTeam]] += 1;
  }

  private updateNoise() {
    for (let i = 0; i < N; i++) {
      if (this.role[i] === Role.FWD) this.noise[i] = -3.5 + this.rand() * 5; // run behind/in front of the line
      else this.noise[i] = -1 + this.rand() * 2;
    }
    this.sc[SC.noiseNext] = this.sc[SC.step] + 120 + Math.floor(this.rand() * 120);
  }

  private secondLastQ(team: 0 | 1): number {
    const off = team === 0 ? TEAM_SIZE : 0;
    for (let k = 0; k < TEAM_SIZE; k++) this.oppXs[k] = this.px[off + k];
    return secondLastOpponentQ(team, this.oppXs);
  }

  // ---- decision layer: where does everybody want to be? ----------------------------------------
  private inBox(team: 0 | 1, x: number, y: number): boolean {
    return progress(team, x) <= PENALTY_DEPTH && y >= BOX_Y0 - 0.5 && y <= BOX_Y1 + 0.5;
  }

  private nearestField(team: 0 | 1, x: number, y: number, skip: number, allowGk: boolean): number {
    let best = -1;
    let bd = Infinity;
    const off = team * TEAM_SIZE;
    for (let k = allowGk ? 0 : 1; k < TEAM_SIZE; k++) {
      const i = off + k;
      if (i === skip || this.assigned[i]) continue;
      const d = (this.px[i] - x) ** 2 + (this.py[i] - y) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  private assign(i: number, x: number, y: number, inten: number) {
    this.tx[i] = x;
    this.ty[i] = y;
    this.inten[i] = inten;
    this.assigned[i] = 1;
  }

  /** Where would the loose ball be after tau seconds (linear deceleration)? */
  private ballAt(tau: number): [number, number] {
    const sc = this.sc;
    const v = Math.hypot(sc[SC.bvx], sc[SC.bvy]);
    if (v < 1e-6) return [sc[SC.bx], sc[SC.by]];
    const trav = tau >= v / BALL_DECEL ? (v * v) / (2 * BALL_DECEL) : v * tau - 0.5 * BALL_DECEL * tau * tau;
    return [clamp(sc[SC.bx] + (sc[SC.bvx] / v) * trav, 0, PITCH_L), clamp(sc[SC.by] + (sc[SC.bvy] / v) * trav, 0, PITCH_W)];
  }

  private computeTargets() {
    const sc = this.sc;
    this.assigned.fill(0);
    this.secondLast[0] = this.secondLastQ(0);
    this.secondLast[1] = this.secondLastQ(1);
    const owner = sc[SC.owner];
    const ownerTeam = owner >= 0 ? teamOf(owner) : -1;
    const bx = sc[SC.bx];
    const by = sc[SC.by];
    // A pass only "pulls" players towards its target while the ball is still travelling to it;
    // once it has stopped or gone past, it is just a loose ball.
    const passFlying =
      sc[SC.passActive] === 1 &&
      Math.hypot(sc[SC.bvx], sc[SC.bvy]) > 1.5 &&
      (sc[SC.passTx] - bx) * sc[SC.bvx] + (sc[SC.passTy] - by) * sc[SC.bvy] > 0;

    for (let t = 0 as 0 | 1; t < 2; t = (t + 1) as 0 | 1) {
      const dir = t === 0 ? 1 : -1;
      const off = t * TEAM_SIZE;
      const gk = off;
      if (owner >= 0 && ownerTeam === t) {
        this.carrierTargets(t, owner);
      } else if (owner >= 0) {
        // Opponent has the ball: press the carrier, cover behind the presser.
        const cx = this.px[owner] + this.vx[owner] * 0.35;
        const cy = this.py[owner] + this.vy[owner] * 0.35;
        const p1 = this.nearestField(t, this.px[owner], this.py[owner], -1, false);
        if (p1 >= 0) this.assign(p1, cx, cy, 1);
        const p2 = this.nearestField(t, this.px[owner], this.py[owner], -1, false);
        if (p2 >= 0) this.assign(p2, cx - dir * 4, cy + (this.py[owner] < PITCH_W / 2 ? 3 : -3), 0.9);
      } else if (sc[SC.restartTeam] === t) {
        const r = this.nearestRetriever(t);
        if (r >= 0) this.assign(r, bx, by, 1);
      } else if (sc[SC.restartTeam] >= 0) {
        // opponents' restart: hold shape
      } else if (passFlying && sc[SC.passTeam] === t) {
        const j = sc[SC.passIntended];
        if (j >= 0) this.assign(j, sc[SC.passTx], sc[SC.passTy], 1);
      } else if (passFlying) {
        const p1 = this.nearestField(t, sc[SC.passTx], sc[SC.passTy], -1, false);
        if (p1 >= 0) this.assign(p1, sc[SC.passTx], sc[SC.passTy], 1);
      } else {
        // Loose ball (tackle, rebound, shot): nearest two chase where it will be.
        const [lx, ly] = this.ballAt(0.8);
        const allowGk = this.inBox(t, lx, ly);
        const p1 = this.nearestField(t, lx, ly, -1, allowGk);
        if (p1 >= 0) this.assign(p1, lx, ly, 1);
        const p2 = this.nearestField(t, lx, ly, -1, false);
        if (p2 >= 0) this.assign(p2, lx, ly, 0.9);
      }
      if (!this.assigned[gk]) this.keeperTarget(t);
      for (let k = 1; k < TEAM_SIZE; k++) if (!this.assigned[off + k]) this.anchorTarget(off + k, t);
    }
    // Clamp every target to the player's allowed region.
    for (let i = 0; i < N; i++) {
      this.tx[i] = clamp(this.tx[i], this.minX[i], this.maxX[i]);
      this.ty[i] = clamp(this.ty[i], this.minY[i], this.maxY[i]);
    }
  }

  private nearestRetriever(t: 0 | 1): number {
    const bx = this.sc[SC.bx];
    const by = this.sc[SC.by];
    return this.nearestField(t, bx, by, -1, this.inBox(t, bx, by));
  }

  private keeperTarget(t: 0 | 1) {
    const sc = this.sc;
    const gk = t * TEAM_SIZE;
    const ballQ = progress(t, sc[SC.bx]);
    let tq = 2.5 + clamp((30 - ballQ) * 0.2, 0, 8);
    let ty = PITCH_W / 2 + clamp((sc[SC.by] - PITCH_W / 2) * 0.3, -5, 5);
    let inten = 0.7;
    const towardsGoal = (t === 0 ? -sc[SC.bvx] : sc[SC.bvx]) > 6;
    if (sc[SC.owner] < 0 && sc[SC.shotActive] === 1 && sc[SC.shotTeam] !== t && towardsGoal) {
      const goalX = t === 0 ? 0 : PITCH_L;
      const k = (goalX - sc[SC.bx]) / sc[SC.bvx];
      ty = clamp(sc[SC.by] + sc[SC.bvy] * k, GOAL_Y0 - 1, GOAL_Y1 + 1);
      tq = 1.5;
      inten = 1;
    }
    this.assign(gk, worldX(t, tq), ty, inten);
  }

  private anchorTarget(i: number, t: 0 | 1) {
    const sc = this.sc;
    const inPoss = sc[SC.possTeam] === t;
    const role = this.role[i];
    const ballQ = progress(t, sc[SC.bx]);
    const follow = role === Role.DEF ? 0.45 : role === Role.MID ? 0.6 : 0.5;
    const phase = inPoss ? (role === Role.DEF ? 3 : role === Role.MID ? 5 : 4) : role === Role.DEF ? -2 : role === Role.MID ? -4 : -8;
    let tq = this.baseQ[i] + 0.33 * (ballQ - HALF_L) * follow + phase;
    if (inPoss && role === Role.FWD) {
      // Attackers probe the offside line: sometimes just level, sometimes beyond it.
      tq = clamp(this.secondLast[t] + this.noise[i], HALF_L + 1, PITCH_L - 3);
    } else if (inPoss && role === Role.MID) {
      tq += 0.2 * this.noise[i];
    }
    const spread = inPoss ? 1.1 : 0.88;
    // Deterministic function of the step: players keep making small runs instead of standing still.
    const time = sc[SC.step] * DT;
    const ax = role === Role.DEF ? 1.8 : role === Role.MID ? 3 : 2.2;
    const ay = role === Role.DEF ? 2.2 : role === Role.MID ? 3.5 : 3.5;
    const hold = inPoss && role === Role.FWD ? 0.3 : 1;
    tq += ax * hold * Math.sin(this.wobRx[i] * time + this.wobPx[i]);
    const ty =
      PITCH_W / 2 + (this.baseY[i] - PITCH_W / 2) * spread + 0.25 * (sc[SC.by] - PITCH_W / 2) +
      ay * Math.sin(this.wobRy[i] * time + this.wobPy[i]);
    this.assign(i, worldX(t, clamp(tq, 3, PITCH_L - 3)), ty, 0.33);
  }

  private carrierTargets(t: 0 | 1, c: number) {
    const dir = t === 0 ? 1 : -1;
    if (this.role[c] === Role.GK) {
      this.assign(c, this.px[c], this.py[c], 0);
    } else {
      // Dribble towards goal, drifting to the centre and away from close opponents.
      const q = progress(t, this.px[c]);
      let ty = this.py[c] + (PITCH_W / 2 - this.py[c]) * 0.4;
      const oppOff = (1 - t) * TEAM_SIZE;
      for (let k = 0; k < TEAM_SIZE; k++) {
        const o = oppOff + k;
        const ahead = (this.px[o] - this.px[c]) * dir;
        if (ahead > 0 && ahead < 9) {
          const lat = this.py[o] - this.py[c];
          if (Math.abs(lat) < 4) ty -= Math.sign(lat || 1) * (4 - Math.abs(lat)) * 1.5;
        }
      }
      this.assign(c, worldX(t, Math.min(q + 14, PITCH_L - 2)), ty, 0.85);
    }
    // Two nearest supporting teammates (not forwards, who hold the line) offer passing options.
    let n = 0;
    const off = t * TEAM_SIZE;
    for (let s = 0; s < 2; s++) {
      let best = -1;
      let bd = Infinity;
      for (let k = 1; k < TEAM_SIZE; k++) {
        const i = off + k;
        if (i === c || this.assigned[i] || this.role[i] === Role.FWD) continue;
        const d = (this.px[i] - this.px[c]) ** 2 + (this.py[i] - this.py[c]) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0) {
        const side = n++ === 0 ? 9 : -9;
        this.assign(best, this.px[c] + dir * 7, this.py[c] + side, 0.7);
      }
    }
  }

  // ---- locomotion: acceleration/speed-capped steering with predictive braking ---------------------
  private movePlayers() {
    const px = this.px, py = this.py, vx = this.vx, vy = this.vy;
    const nvx = new Float64Array(N);
    const nvy = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      let dx = this.tx[i] - px[i];
      let dy = this.ty[i] - py[i];
      const d = Math.hypot(dx, dy);
      const top = Math.min(this.top[i] * this.inten[i], MAX_SPEED);
      let sp = d > 0.08 ? Math.min(top, Math.sqrt(2 * A_ARRIVE * d)) : 0;
      if (d > 0) { dx /= d; dy /= d; }
      let dvx = dx * sp;
      let dvy = dy * sp;

      for (let pass = 0; pass < 2; pass++) {
        for (let j = 0; j < N; j++) {
          if (j === i) continue;
          const ddx = px[j] - px[i];
          const ddy = py[j] - py[i];
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 > NEIGHBOUR_RANGE * NEIGHBOUR_RANGE) continue;
          const dd = Math.sqrt(d2);
          let ux = 1, uy = 0;
          if (dd > 1e-9) { ux = ddx / dd; uy = ddy / dd; } else if (i > j) { ux = -1; }
          if (pass === 0 && dd < SOFT_SEP) {
            const push = ((SOFT_SEP - dd) / SOFT_SEP) * 2.5;
            dvx -= ux * push;
            dvy -= uy * push;
          }
          // Never approach faster than we can brake to S_EFF given the neighbour's own velocity.
          const rel = (dvx - vx[j]) * ux + (dvy - vy[j]) * uy;
          const cap = Math.sqrt(2 * A_PAIR * Math.max(dd - S_EFF, 0));
          if (rel > cap) { dvx -= (rel - cap) * ux; dvy -= (rel - cap) * uy; }
        }
        // Walls (pitch inset / goalkeeper box): same braking logic per axis.
        if (dvx > 0) dvx = Math.min(dvx, Math.sqrt(2 * A_WALL * Math.max(this.maxX[i] - px[i], 0)));
        else dvx = Math.max(dvx, -Math.sqrt(2 * A_WALL * Math.max(px[i] - this.minX[i], 0)));
        if (dvy > 0) dvy = Math.min(dvy, Math.sqrt(2 * A_WALL * Math.max(this.maxY[i] - py[i], 0)));
        else dvy = Math.max(dvy, -Math.sqrt(2 * A_WALL * Math.max(py[i] - this.minY[i], 0)));
      }
      // Hard safety constraints (looser than the planning caps above) are projected onto the
      // desired velocity together with the acceleration disc. The disc is applied last so the
      // acceleration cap is exact; with the planning margins the safety constraints are met too.
      let ux = dvx;
      let uy = dvy;
      const amax = MAX_ACCEL * DT;
      for (let it = 0; it < 4; it++) {
        const hiX = Math.sqrt(2 * A_HARD * Math.max(this.maxX[i] - px[i], 0));
        const loX = -Math.sqrt(2 * A_HARD * Math.max(px[i] - this.minX[i], 0));
        const hiY = Math.sqrt(2 * A_HARD * Math.max(this.maxY[i] - py[i], 0));
        const loY = -Math.sqrt(2 * A_HARD * Math.max(py[i] - this.minY[i], 0));
        ux = Math.min(Math.max(ux, loX), hiX);
        uy = Math.min(Math.max(uy, loY), hiY);
        for (let j = 0; j < N; j++) {
          if (j === i) continue;
          const ddx = px[j] - px[i];
          const ddy = py[j] - py[i];
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 > HARD_RANGE * HARD_RANGE) continue;
          const dd = Math.sqrt(d2);
          if (dd < 1e-9) continue;
          const nx = ddx / dd;
          const ny = ddy / dd;
          const rel = (ux - vx[j]) * nx + (uy - vy[j]) * ny;
          const cap = Math.sqrt(2 * A_HARD * Math.max(dd - S_HARD, 0));
          if (rel > cap) { ux -= (rel - cap) * nx; uy -= (rel - cap) * ny; }
        }
        let ax = ux - vx[i];
        let ay = uy - vy[i];
        const am = Math.hypot(ax, ay);
        if (am > amax) { ax *= amax / am; ay *= amax / am; ux = vx[i] + ax; uy = vy[i] + ay; }
      }
      const s = Math.hypot(ux, uy);
      if (s > MAX_SPEED) { ux *= MAX_SPEED / s; uy *= MAX_SPEED / s; }
      nvx[i] = ux;
      nvy[i] = uy;
    }
    const ox = this.prevPx; // reuse: positions before the move are in prevPx/prevPy
    const oy = this.prevPy;
    for (let i = 0; i < N; i++) {
      vx[i] = nvx[i];
      vy[i] = nvy[i];
      px[i] += vx[i] * DT;
      py[i] += vy[i] * DT;
    }
    this.enforceConstraints();
    for (let i = 0; i < N; i++) this.dist[i] += Math.hypot(px[i] - ox[i], py[i] - oy[i]);
  }

  /**
   * Safety net. The braking caps above should make this a no-op; if it ever fires it is counted
   * (tests assert the counter stays 0) and the hard constraints win.
   */
  private enforceConstraints() {
    const px = this.px, py = this.py;
    for (let iter = 0; iter < 8; iter++) {
      let moved = false;
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const dx = px[j] - px[i];
          const dy = py[j] - py[i];
          const d = Math.hypot(dx, dy);
          if (d >= MIN_SEP) continue;
          const ux = d > 1e-9 ? dx / d : 1;
          const uy = d > 1e-9 ? dy / d : 0;
          const push = (MIN_SEP + 1e-6 - d) / 2;
          px[i] -= ux * push; py[i] -= uy * push;
          px[j] += ux * push; py[j] += uy * push;
          this.vx[i] = 0; this.vy[i] = 0; this.vx[j] = 0; this.vy[j] = 0;
          this.sc[SC.corrections] += 1;
          moved = true;
        }
      }
      for (let i = 0; i < N; i++) {
        const gk = this.role[i] === Role.GK;
        const t = teamOf(i);
        const lx = gk ? (t === 0 ? 0 : PITCH_L - PENALTY_DEPTH) : 0;
        const hx = gk ? (t === 0 ? PENALTY_DEPTH : PITCH_L) : PITCH_L;
        const ly = gk ? BOX_Y0 - 0.5 : 0;
        const hy = gk ? BOX_Y1 + 0.5 : PITCH_W;
        const cx = clamp(px[i], lx, hx);
        const cy = clamp(py[i], ly, hy);
        if (cx !== px[i] || cy !== py[i]) {
          px[i] = cx; py[i] = cy;
          this.vx[i] = 0; this.vy[i] = 0;
          this.sc[SC.corrections] += 1;
          moved = true;
        }
      }
      if (!moved) break;
    }
  }

  // ---- ball, possession, passing, shooting, offside ------------------------------------------
  private emit(type: EventType, team: 0 | 1, player: number, text: string, players?: number[]) {
    this.pending.push({ step: this.sc[SC.step], type, team, player, players, text });
  }

  private updateBall() {
    const sc = this.sc;
    const owner = sc[SC.owner];
    if (owner >= 0) {
      this.carryBall(owner);
      this.tackleCheck(owner);
      if (sc[SC.owner] >= 0 && sc[SC.step] >= sc[SC.nextDecision]) this.decide(sc[SC.owner]);
      return;
    }
    // Free ball: linear deceleration, integrate, boundaries, then who gets to it first.
    let vx = sc[SC.bvx];
    let vy = sc[SC.bvy];
    const sp = Math.hypot(vx, vy);
    if (sp > 0) {
      const ns = Math.max(0, sp - BALL_DECEL * DT);
      vx *= ns / sp; vy *= ns / sp;
    }
    sc[SC.bvx] = vx; sc[SC.bvy] = vy;
    sc[SC.bx] += vx * DT;
    sc[SC.by] += vy * DT;
    if (sc[SC.bx] < 0 || sc[SC.bx] > PITCH_L || sc[SC.by] < 0 || sc[SC.by] > PITCH_W) {
      this.ballOut();
      return;
    }
    if (sc[SC.shotActive] === 1 && Math.hypot(sc[SC.bvx], sc[SC.bvy]) < 3) sc[SC.shotActive] = 0;
    if (sc[SC.passActive] === 1 && Math.hypot(sc[SC.bvx], sc[SC.bvy]) < 0.5) {
      // The pass has died without anyone playing it: the passage of play is over.
      sc[SC.passActive] = 0;
      this.mark.fill(0);
    }
    this.tryControl();
  }

  private carryBall(o: number) {
    const sc = this.sc;
    const dir = teamOf(o) === 0 ? 1 : -1;
    const sp = Math.hypot(this.vx[o], this.vy[o]);
    const fx = sp > 0.5 ? this.vx[o] / sp : dir;
    const fy = sp > 0.5 ? this.vy[o] / sp : 0;
    const k = Math.min(1, 8 * DT);
    sc[SC.box] += (fx * CARRY_OFFSET - sc[SC.box]) * k;
    sc[SC.boy] += (fy * CARRY_OFFSET - sc[SC.boy]) * k;
    sc[SC.bx] = clamp(this.px[o] + sc[SC.box], 0, PITCH_L);
    sc[SC.by] = clamp(this.py[o] + sc[SC.boy], 0, PITCH_W);
    sc[SC.bvx] = this.vx[o];
    sc[SC.bvy] = this.vy[o];
  }

  private tackleCheck(o: number) {
    const sc = this.sc;
    const t = teamOf(o);
    const off = (1 - t) * TEAM_SIZE;
    for (let k = 1; k < TEAM_SIZE; k++) {
      const d = off + k;
      if (this.lock[d] > sc[SC.step]) continue;
      const dist = Math.hypot(this.px[d] - this.px[o], this.py[d] - this.py[o]);
      if (dist > TACKLE_R) continue;
      if (this.rand() < TACKLE_P * this.skill[d] * (1.3 - this.skill[o] * 0.5)) {
        // Ball spills loose towards the tackler.
        const ux = (this.px[d] - this.px[o]) / (dist || 1);
        const uy = (this.py[d] - this.py[o]) / (dist || 1);
        sc[SC.bvx] = ux * 3.5 + this.gauss() * 0.6;
        sc[SC.bvy] = uy * 3.5 + this.gauss() * 0.6;
        sc[SC.owner] = -1;
        this.lock[o] = sc[SC.step] + 45;
        this.emit('turnover', t, o, `#${playerNumber(o)} dispossessed`);
        return;
      }
    }
  }

  private tryControl() {
    const sc = this.sc;
    const bx = sc[SC.bx], by = sc[SC.by];
    const speed = Math.hypot(sc[SC.bvx], sc[SC.bvy]);
    let best = -1;
    let bd = Infinity;
    for (let i = 0; i < N; i++) {
      if (this.lock[i] > sc[SC.step]) continue;
      const t = teamOf(i);
      if (sc[SC.restartTeam] >= 0 && sc[SC.restartTeam] !== t) continue;
      const isGk = this.role[i] === Role.GK;
      if (!isGk && speed > 20) continue;
      const d = Math.hypot(this.px[i] - bx, this.py[i] - by);
      const diving = isGk && sc[SC.shotActive] === 1 && sc[SC.shotTeam] !== t;
      if (d > (diving ? GK_DIVE_R : isGk ? GK_CONTROL_R : CONTROL_R)) continue;
      if (d < bd) { bd = d; best = i; }
    }
    if (best < 0) return;
    if (this.role[best] === Role.GK && sc[SC.shotActive] === 1 && sc[SC.shotTeam] !== teamOf(best)) {
      if (this.rand() > 0.3 * this.skill[best] + 0.6) {
        this.lock[best] = sc[SC.step] + 90; // beaten
        return;
      }
      this.emit('save', teamOf(best), best, `Save by #${playerNumber(best)}`);
    }
    this.gainControl(best);
  }

  private gainControl(i: number) {
    const sc = this.sc;
    const t = teamOf(i);
    if (sc[SC.passActive] === 1) {
      sc[SC.passActive] = 0;
      if (t === sc[SC.passTeam]) {
        // First touch after the pass by a teammate: offence iff he was marked in an offside position.
        const marked = new Set<number>();
        for (let m = 0; m < N; m++) if (this.mark[m] === 1 && teamOf(m) === t) marked.add(m);
        const offender = judgeOffence(marked, null, i);
        if (offender !== null) {
          this.callOffence(offender);
          return;
        }
        sc[SC.comp0 + t] += 1;
      } else {
        this.mark.fill(0);
      }
    }
    if (sc[SC.possTeam] !== t && sc[SC.restartTeam] < 0) this.emit('turnover', t, i, `Possession: ${t === 0 ? 'Home' : 'Away'}`);
    sc[SC.owner] = i;
    sc[SC.possTeam] = t;
    sc[SC.lastTouchTeam] = t;
    sc[SC.restartTeam] = -1;
    sc[SC.shotActive] = 0;
    sc[SC.box] = sc[SC.bx] - this.px[i];
    sc[SC.boy] = sc[SC.by] - this.py[i];
    sc[SC.nextDecision] = sc[SC.step] + (this.role[i] === Role.GK ? 70 + Math.floor(this.rand() * 60) : 30 + Math.floor(this.rand() * 40));
  }

  private callOffence(p: number) {
    const sc = this.sc;
    const t = teamOf(p);
    sc[SC.offences0 + t] += 1;
    sc[SC.offStep] = sc[SC.step];
    sc[SC.offPlayer] = p;
    sc[SC.offTeam] = t;
    // Indirect free kick to the defending team from where the offender stood when the ball was played.
    sc[SC.bx] = clamp(this.markX[p], 0.5, PITCH_L - 0.5);
    sc[SC.by] = clamp(this.markY[p], 0.5, PITCH_W - 0.5);
    sc[SC.bvx] = 0; sc[SC.bvy] = 0;
    sc[SC.owner] = -1;
    sc[SC.restartTeam] = 1 - t;
    sc[SC.possTeam] = 1 - t;
    sc[SC.passActive] = 0;
    sc[SC.shotActive] = 0;
    this.teleported = true;
    this.emit('offence', t, p, `OFFSIDE: ${t === 0 ? 'Home' : 'Away'} #${playerNumber(p)}`);
  }

  private ballOut() {
    const sc = this.sc;
    const x = sc[SC.bx];
    const y = sc[SC.by];
    sc[SC.bvx] = 0; sc[SC.bvy] = 0;
    sc[SC.passActive] = 0;
    const wasShot = sc[SC.shotActive] === 1;
    sc[SC.shotActive] = 0;
    sc[SC.bx] = clamp(x, 0.2, PITCH_L - 0.2);
    sc[SC.by] = clamp(y, 0.2, PITCH_W - 0.2);
    if ((x < 0 || x > PITCH_L) && y >= GOAL_Y0 && y <= GOAL_Y1) {
      const scorer = x > PITCH_L ? 0 : 1;
      sc[SC.goals0 + scorer] += 1;
      sc[SC.goalStep] = sc[SC.step];
      sc[SC.restartTeam] = 1 - scorer;
      sc[SC.possTeam] = 1 - scorer;
      this.emit('goal', scorer as 0 | 1, -1, `GOAL! ${scorer === 0 ? 'Home' : 'Away'} (${sc[SC.goals0]}–${sc[SC.goals1]})`);
      return;
    }
    const awarded = (1 - sc[SC.lastTouchTeam]) as 0 | 1;
    sc[SC.restartTeam] = awarded;
    sc[SC.possTeam] = awarded;
    this.emit('out', awarded, -1, wasShot ? 'Shot off target' : 'Ball out of play');
  }

  // ---- the ball carrier's decisions ------------------------------------------------------------
  private decide(c: number) {
    const sc = this.sc;
    const t = teamOf(c);
    const goalX = t === 0 ? PITCH_L : 0;
    const gd = Math.hypot(goalX - this.px[c], PITCH_W / 2 - this.py[c]);
    const isGk = this.role[c] === Role.GK;
    const oppOff = (1 - t) * TEAM_SIZE;
    let pressure = Infinity;
    for (let k = 0; k < TEAM_SIZE; k++) pressure = Math.min(pressure, Math.hypot(this.px[oppOff + k] - this.px[c], this.py[oppOff + k] - this.py[c]));

    if (!isGk && gd < 24 && this.rand() < (gd < 14 ? 0.06 : 0.02)) {
      this.shoot(c, goalX);
      return;
    }
    const passP = isGk ? 1 : 0.4 + (pressure < 5 ? 0.3 : 0) + (progress(t, this.px[c]) > 90 ? 0.15 : 0);
    const cand = this.bestPass(c);
    if (cand.j >= 0 && this.rand() < passP) {
      this.playPass(c, cand.j, cand.x, cand.y);
      return;
    }
    sc[SC.nextDecision] = sc[SC.step] + 36 + Math.floor(this.rand() * 48);
  }

  private bestPass(c: number): { j: number; x: number; y: number } {
    const t = teamOf(c);
    const off = t * TEAM_SIZE;
    const oppOff = (1 - t) * TEAM_SIZE;
    const ballQ = progress(t, this.sc[SC.bx]);
    const secondLast = this.secondLastQ(t);
    let best = -1;
    let bs = -Infinity;
    let bX = 0, bY = 0;
    for (let k = 0; k < TEAM_SIZE; k++) {
      const j = off + k;
      if (j === c) continue;
      const d = Math.hypot(this.px[j] - this.px[c], this.py[j] - this.py[c]);
      if (d < 7 || d > 45) continue;
      if (k === 0 && this.role[c] !== Role.GK && progress(t, this.px[c]) > 40) continue;
      const qj = progress(t, this.px[j]);
      // Avoid passing to a teammate in an offside position (most of the time).
      if (isOffsidePosition(qj, ballQ, secondLast) && this.rand() < PASS_AWARENESS) continue;
      // Lead the pass.
      const tt = d / 13;
      const lx = clamp(this.px[j] + this.vx[j] * tt * 0.8, 1.5, PITCH_L - 1.5);
      const ly = clamp(this.py[j] + this.vy[j] * tt * 0.8, 1.5, PITCH_W - 1.5);
      let lane = Infinity;
      let open = Infinity;
      for (let m = 0; m < TEAM_SIZE; m++) {
        const o = oppOff + m;
        lane = Math.min(lane, segDist(this.px[o], this.py[o], this.px[c], this.py[c], lx, ly));
        open = Math.min(open, Math.hypot(this.px[o] - lx, this.py[o] - ly));
      }
      if (lane < 2) continue;
      const prog = progress(t, lx) - ballQ;
      const score = 0.08 * prog + 0.25 * Math.min(open, 10) + 0.35 * Math.min(lane, 6) - 0.02 * Math.abs(d - 22) + this.rand() * 1.5;
      if (score > bs) { bs = score; best = j; bX = lx; bY = ly; }
    }
    return { j: best, x: bX, y: bY };
  }

  private playPass(c: number, j: number, tx: number, ty: number) {
    const sc = this.sc;
    const t = teamOf(c);
    // Offside positions are fixed at the instant the ball is played.
    const bq = progress(t, sc[SC.bx]);
    const sl = this.secondLastQ(t);
    this.mark.fill(0);
    const marked: number[] = [];
    for (let k = 0; k < TEAM_SIZE; k++) {
      const m = t * TEAM_SIZE + k;
      if (m === c) continue;
      if (isOffsidePosition(progress(t, this.px[m]), bq, sl)) {
        this.mark[m] = 1;
        this.markX[m] = this.px[m];
        this.markY[m] = this.py[m];
        marked.push(m);
      }
    }
    sc[SC.markExpire] = sc[SC.step] + MARK_STEPS;
    sc[SC.att0 + t] += 1;
    if (marked.length) {
      sc[SC.offPos0 + t] += marked.length;
      this.emit('offside-position', t, -1, `Offside position: ${marked.map((m) => '#' + playerNumber(m)).join(', ')}`, marked);
    }
    sc[SC.lastTouchTeam] = t;
    sc[SC.owner] = -1;
    this.lock[c] = sc[SC.step] + 30;

    const dx = tx - sc[SC.bx];
    const dy = ty - sc[SC.by];
    const d = Math.hypot(dx, dy) || 1;
    const v0 = clamp(Math.sqrt(5 * 5 + 2 * BALL_DECEL * d), 9, 24);
    const ang = Math.atan2(dy, dx) + this.gauss() * (0.012 + 0.0012 * d) * (1.4 - this.skill[c]);
    sc[SC.bvx] = Math.cos(ang) * v0;
    sc[SC.bvy] = Math.sin(ang) * v0;
    sc[SC.passActive] = 1;
    sc[SC.passPasser] = c;
    sc[SC.passIntended] = j;
    sc[SC.passTeam] = t;
    sc[SC.passTx] = tx;
    sc[SC.passTy] = ty;

    // Offence if the pass is intended for an attacker in an offside position.
    const offender = judgeOffence(marked, j, null);
    if (offender !== null) this.callOffence(offender);
  }

  private shoot(c: number, goalX: number) {
    const sc = this.sc;
    const t = teamOf(c);
    const ty = PITCH_W / 2 + (this.rand() - 0.5) * 2 * 5.5 + this.gauss() * (1.4 - this.skill[c]) * 3.0;
    const dx = goalX - sc[SC.bx];
    const dy = ty - sc[SC.by];
    const d = Math.hypot(dx, dy);
    const v = 22 + this.rand() * 5;
    sc[SC.bvx] = (dx / d) * v;
    sc[SC.bvy] = (dy / d) * v;
    sc[SC.owner] = -1;
    sc[SC.shotActive] = 1;
    sc[SC.shotTeam] = t;
    sc[SC.passActive] = 0;
    sc[SC.lastTouchTeam] = t;
    sc[SC.shots0 + t] += 1;
    this.lock[c] = sc[SC.step] + 30;
    this.emit('shot', t, c, `Shot: ${t === 0 ? 'Home' : 'Away'} #${playerNumber(c)}`);
  }
}

function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax, aby = by - ay;
  const l2 = abx * abx + aby * aby;
  const t = l2 === 0 ? 0 : clamp(((px - ax) * abx + (py - ay) * aby) / l2, 0, 1);
  return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
}
