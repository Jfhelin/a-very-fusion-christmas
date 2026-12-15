export const DT = 1 / 60;
export const PITCH = { length: 105, width: 68 };
export const MAX_SPEED = 9;
export const MAX_ACCELERATION = 4;
export const MATCH_TICKS = 90 * 60 * 60;
export const PLAN_TICKS = 180;
export type Team = 0 | 1;
export type Formation = '4-3-3' | '4-4-2' | '3-5-2';
export type Vec = { x: number; y: number };
export type Player = Vec & {
  id: number; team: Team; number: number; name: string; role: string;
  vx: number; vy: number; distance: number;
  anchor: Vec; from: Vec; to: Vec;
};
export type MatchEvent = {
  tick: number; type: 'pass' | 'interception' | 'offside' | 'goal';
  team: Team; player: number; text: string;
};
export type OffsidePhase = {
  team: Team; passer: number; intended: number; positions: number[]; tick: number;
};
export type Pass = { from: Vec; to: Vec; target: number; passer: number; start: number; duration: number };
export type State = {
  tick: number; rng: number; formation: Formation; players: Player[];
  ball: Vec; owner: number | null; possession: Team; possessionTicks: [number, number];
  pass: Pass | null; nextPass: number; offside: OffsidePhase | null;
  events: MatchEvent[]; passes: [number, number]; completed: [number, number]; score: [number, number];
};
export type HeatSample = { tick: number; positions: number[]; possession: Team };
export type RenderFrame = { players: Vec[]; ball: Vec };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const length = (v: Vec) => Math.hypot(v.x, v.y);
const names = [
  'R. Parker', 'A. Walker', 'J. Silva', 'M. Brooks', 'T. Okafor', 'L. Bennett',
  'E. Martin', 'N. Costa', 'O. Hughes', 'D. Rivera', 'K. Adeyemi',
  'M. Jensen', 'L. Santos', 'B. White', 'A. Diallo', 'S. Kim', 'R. Moreno',
  'J. Eriksen', 'T. Lewis', 'I. Hassan', 'F. Rossi', 'C. Laurent',
];

function random(s: State) {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function hash(seed: string) {
  let n = 2166136261;
  for (const char of seed) n = Math.imul(n ^ char.charCodeAt(0), 16777619);
  return n >>> 0;
}

function anchors(formation: Formation): { point: Vec; role: string }[] {
  const rows = formation.split('-').map(Number);
  const result = [{ point: { x: 5, y: 34 }, role: 'GK' }];
  rows.forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      result.push({
        point: { x: [24, 43, 65][row], y: 8 + (52 * (i + 0.5)) / count },
        role: ['DEF', 'MID', 'FWD'][row],
      });
    }
  });
  return result;
}

export function createMatch(seed: string, formation: Formation = '4-3-3'): State {
  const base = anchors(formation);
  const players: Player[] = [];
  for (const team of [0, 1] as const) {
    base.forEach(({ point, role }, i) => {
      // Stagger the mirrored sides to avoid coincident midfield starting positions.
      const p = { x: team ? 105 - point.x : point.x, y: point.y + (team ? 1.5 : -1.5) };
      players.push({
        ...p, id: team * 11 + i, team, number: i + 1, name: names[team * 11 + i],
        role, vx: 0, vy: 0, distance: 0, anchor: { ...p }, from: { ...p }, to: { ...p },
      });
    });
  }
  const state: State = {
    tick: 0, rng: hash(seed), formation, players, owner: 6, ball: { x: players[6].x, y: players[6].y },
    possession: 0, possessionTicks: [0, 0], pass: null, nextPass: 90,
    offside: null, events: [], passes: [0, 0], completed: [0, 0], score: [0, 0],
  };
  planMovement(state);
  return state;
}

/** Team 0 attacks +x. Clamp only the visual line, not the Law 11 predicate. */
export function offsideLine(players: Pick<Player, 'team' | 'x'>[], ball: Vec, team: Team) {
  const opponents = players.filter(p => p.team !== team).map(p => p.x).sort((a, b) => a - b);
  const defender = team === 0 ? opponents[opponents.length - 2] : opponents[1];
  return team === 0 ? Math.max(52.5, ball.x, defender) : Math.min(52.5, ball.x, defender);
}

export function isOffsidePosition(
  attacker: Pick<Player, 'x' | 'team'>, ball: Vec, players: Pick<Player, 'team' | 'x'>[],
) {
  const opponents = players.filter(p => p.team !== attacker.team).map(p => p.x).sort((a, b) => a - b);
  const defender = attacker.team === 0 ? opponents[opponents.length - 2] : opponents[1];
  return attacker.team === 0
    ? attacker.x > 52.5 && attacker.x > ball.x && attacker.x > defender
    : attacker.x < 52.5 && attacker.x < ball.x && attacker.x < defender;
}

export function offsideOffence(phase: OffsidePhase | null, intended: number | null, nextTouch: number | null) {
  return !!phase && phase.positions.some(id => id === intended || id === nextTouch);
}

/** Exact minimum distance of two synchronized straight-line trajectories. */
function pathSeparation(a: Vec, at: Vec, b: Vec, bt: Vec) {
  const x = a.x - b.x, y = a.y - b.y;
  const dx = at.x - a.x - (bt.x - b.x), dy = at.y - a.y - (bt.y - b.y);
  const d = dx * dx + dy * dy;
  const t = d ? clamp(-(x * dx + y * dy) / d, 0, 1) : 0;
  return Math.hypot(x + dx * t, y + dy * t);
}

function bounds(p: Player, target: Vec): Vec {
  return {
    x: clamp(target.x, p.role === 'GK' ? (p.team === 0 ? 0.6 : 88.5) : 0.6,
      p.role === 'GK' ? (p.team === 0 ? 16.5 : 104.4) : 104.4),
    y: clamp(target.y, p.role === 'GK' ? 13.84 : 0.6, p.role === 'GK' ? 54.16 : 67.4),
  };
}

function planMovement(s: State) {
  // All players share a quintic clock: max f'=1.875, max |f''|=10/sqrt(3).
  // Segment reservation proves separation for every instant, not only sampled frames.
  const seconds = PLAN_TICKS * DT;
  const maxTravel = Math.min(MAX_SPEED * seconds / 1.875, MAX_ACCELERATION * seconds ** 2 / (10 / Math.sqrt(3)));
  s.players.forEach(p => { p.from = { x: p.x, y: p.y }; p.to = { ...p.from }; });
  const priority = [...s.players.slice((s.tick / PLAN_TICKS) % 22), ...s.players.slice(0, (s.tick / PLAN_TICKS) % 22)];
  for (const p of priority) {
    const direction = p.team === 0 ? 1 : -1;
    const inPossession = s.possession === p.team;
    const chasers = s.players.filter(q => q.team === p.team && q.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - s.ball.x, a.y - s.ball.y) - Math.hypot(b.x - s.ball.x, b.y - s.ball.y));
    const chase = chasers.slice(0, 2).some(q => q.id === p.id);
    let target: Vec = {
      x: p.anchor.x + (s.ball.x - 52.5) * 0.25 + direction * (inPossession ? 7 : -4),
      y: p.anchor.y + (s.ball.y - 34) * 0.26,
    };
    if (p.role === 'GK') target = { x: p.team === 0 ? 5 + s.ball.x * 0.06 : 100 - (105 - s.ball.x) * 0.06, y: 34 + (s.ball.y - 34) * 0.35 };
    else if (p.id === s.owner) target = { x: p.x + direction * 8, y: p.y + (34 - p.y) * 0.2 };
    else if (chase && !inPossession) target = { ...s.ball };
    else if (p.role === 'FWD') target.x += direction * 5;
    target.x += (random(s) - 0.5) * 7;
    target.y += (random(s) - 0.5) * 7;
    target = bounds(p, target);
    const dx = target.x - p.x, dy = target.y - p.y;
    const scale = Math.min(1, maxTravel / Math.max(0.001, Math.hypot(dx, dy)));
    let found = false;
    for (const factor of [1, 0.75, 0.5, 0.25, 0.1, 0]) {
      const candidate = { x: p.x + dx * scale * factor, y: p.y + dy * scale * factor };
      if (s.players.every(q => q.id === p.id || pathSeparation(p.from, candidate, q.from, q.to) >= 1.001)) {
        p.to = candidate;
        found = true;
        break;
      }
    }
    if (!found) throw new Error('Movement reservation invariant violated');
  }
}

function event(s: State, e: Omit<MatchEvent, 'tick'>) {
  s.events.push({ ...e, tick: s.tick });
  if (s.events.length > 80) s.events.shift();
}

function restart(s: State, owner: number) {
  s.owner = owner;
  s.possession = s.players[owner].team;
  s.pass = null;
  s.nextPass = s.tick + 60 + Math.floor(random(s) * 90);
}

function callOffside(s: State, attacker: number) {
  const player = s.players[attacker];
  event(s, { type: 'offside', team: player.team, player: attacker, text: `Offside offence · ${player.name}` });
  const opponent = s.players.filter(p => p.team !== player.team)
    .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
  restart(s, opponent.id);
}

function playPass(s: State) {
  if (s.owner === null) return;
  const passer = s.players[s.owner];
  const candidates = s.players.filter(p => p.team === passer.team && p.id !== passer.id && p.role !== 'GK');
  const target = candidates[Math.floor(random(s) * candidates.length)];
  s.ball = { x: passer.x, y: passer.y };
  s.offside = {
    team: passer.team, passer: passer.id, intended: target.id, tick: s.tick,
    positions: s.players.filter(p => p.team === passer.team && p.id !== passer.id && isOffsidePosition(p, s.ball, s.players)).map(p => p.id),
  };
  s.passes[passer.team]++;
  if (offsideOffence(s.offside, target.id, null)) {
    callOffside(s, target.id);
    return;
  }
  const distance = Math.hypot(target.x - passer.x, target.y - passer.y);
  s.pass = {
    from: { ...s.ball }, to: { x: target.x, y: target.y }, target: target.id, passer: passer.id,
    start: s.tick, duration: Math.max(18, Math.round(distance / 17 / DT)),
  };
  s.owner = null;
  event(s, { type: 'pass', team: passer.team, player: target.id, text: `${passer.number} → ${target.number} · Pass played` });
}

export function step(s: State) {
  if (s.tick >= MATCH_TICKS) return;
  s.tick++;
  const t = ((s.tick - 1) % PLAN_TICKS + 1) / PLAN_TICKS;
  const ease = t ** 3 * (10 + t * (-15 + t * 6));
  const derivative = 30 * t ** 2 * (1 - t) ** 2 / (PLAN_TICKS * DT);
  for (const p of s.players) {
    const x = p.from.x + (p.to.x - p.from.x) * ease;
    const y = p.from.y + (p.to.y - p.from.y) * ease;
    p.distance += Math.hypot(x - p.x, y - p.y);
    p.x = x; p.y = y;
    p.vx = (p.to.x - p.from.x) * derivative;
    p.vy = (p.to.y - p.from.y) * derivative;
  }
  s.possessionTicks[s.possession]++;
  if (s.pass) {
    const pass = s.pass;
    const progress = clamp((s.tick - pass.start) / pass.duration, 0, 1);
    s.ball = { x: pass.from.x + (pass.to.x - pass.from.x) * progress, y: pass.from.y + (pass.to.y - pass.from.y) * progress };
    const touches = s.players.filter(p => p.id !== pass.passer && Math.hypot(p.x - s.ball.x, p.y - s.ball.y) < 1.15);
    const toucher = touches.sort((a, b) => Math.hypot(a.x - s.ball.x, a.y - s.ball.y) - Math.hypot(b.x - s.ball.x, b.y - s.ball.y))[0];
    if (toucher || progress === 1) {
      const next = toucher ?? [...s.players].sort((a, b) => Math.hypot(a.x - s.ball.x, a.y - s.ball.y) - Math.hypot(b.x - s.ball.x, b.y - s.ball.y))[0];
      if (offsideOffence(s.offside, null, next.id)) callOffside(s, next.id);
      else {
        if (next.team === s.players[pass.passer].team) s.completed[next.team]++;
        else event(s, { type: 'interception', team: next.team, player: next.id, text: `Possession won · ${next.name}` });
        restart(s, next.id);
        s.offside = null;
      }
    }
  } else if (s.owner !== null) {
    const owner = s.players[s.owner];
    s.ball = { x: owner.x, y: owner.y };
    const challenger = s.players.find(p => p.team !== owner.team && Math.hypot(p.x - owner.x, p.y - owner.y) < 1.65);
    if (challenger && s.tick % 30 === 0 && random(s) < 0.4) {
      event(s, { type: 'interception', team: challenger.team, player: challenger.id, text: `Possession won · ${challenger.name}` });
      restart(s, challenger.id); s.offside = null;
    } else if ((owner.team === 0 ? owner.x > 88 : owner.x < 17) && s.tick >= s.nextPass) {
      if (random(s) < 0.24) {
        s.score[owner.team]++;
        event(s, { type: 'goal', team: owner.team, player: owner.id, text: `Goal! · ${owner.name}` });
      }
      restart(s, owner.team === 0 ? 11 : 0); s.offside = null;
    } else if (s.tick >= s.nextPass) playPass(s);
  }
  if (s.tick % PLAN_TICKS === 0) planMovement(s);
}

export function possessionPercent(s: State): [number, number] {
  const total = s.possessionTicks[0] + s.possessionTicks[1];
  const home = total ? Math.round(s.possessionTicks[0] / total * 100) : 50;
  return [home, 100 - home];
}

export function cloneState(s: State): State { return structuredClone(s); }
function renderFrame(s: State): RenderFrame {
  return { players: s.players.map(p => ({ x: p.x, y: p.y })), ball: { ...s.ball } };
}

export class Replay {
  head: State;
  current: State;
  previous: RenderFrame;
  keyframes = new Map<number, State>();
  samples: HeatSample[] = [];
  constructor(seed: string, formation: Formation) {
    this.head = createMatch(seed, formation);
    this.current = this.head;
    this.previous = renderFrame(this.head);
    this.keyframes.set(0, cloneState(this.head));
    this.capture();
  }
  private capture() {
    this.samples.push({ tick: this.head.tick, possession: this.head.possession, positions: this.head.players.flatMap(p => [p.x, p.y]) });
  }
  advance() {
    if (this.current.tick >= MATCH_TICKS) return;
    this.previous = renderFrame(this.current);
    if (this.current.tick < this.head.tick) {
      step(this.current);
      if (this.current.tick === this.head.tick) this.current = this.head;
    } else {
      step(this.head);
      this.current = this.head;
      if (this.head.tick % 6 === 0) this.capture();
      if (this.head.tick % 300 === 0) this.keyframes.set(this.head.tick, cloneState(this.head));
    }
  }
  seek(tick: number) {
    const target = clamp(Math.round(tick), 0, this.head.tick);
    const key = Math.floor(target / 300) * 300;
    const state = cloneState(this.keyframes.get(key)!);
    while (state.tick < target) step(state);
    this.current = target === this.head.tick ? this.head : state;
    this.previous = renderFrame(this.current);
  }
}

export function magnitude(p: { vx: number; vy: number }) { return length({ x: p.vx, y: p.vy }); }

/** Bounded real-time scheduling: discard stalls, never accumulate hidden-tab debt. */
export class FixedClock {
  accumulator = 0;
  reset() { this.accumulator = 0; }
  frame(elapsed: number, speed: number, advance: () => void) {
    if (elapsed < 0 || elapsed > 0.1) { this.reset(); return 0; }
    this.accumulator += elapsed * speed;
    let steps = 0;
    while (this.accumulator >= DT && steps < 24) {
      advance(); this.accumulator -= DT; steps++;
    }
    return this.accumulator / DT;
  }
}
