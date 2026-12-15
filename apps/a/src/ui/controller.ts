import { MATCH_STEPS, STEP_HZ } from '../sim/constants';
import { FixedStepClock } from '../sim/clock';
import type { FormationName } from '../sim/formations';
import { GRID_H, GRID_W, HeatTimeline, type HeatMode } from '../sim/heatmap';
import { Match } from '../sim/match';
import type { MatchEvent } from '../sim/simulation';
import { paintHeat, renderHeatPng } from './render';

export interface HeatSettings {
  enabled: boolean;
  mode: HeatMode;
  team: 0 | 1;
  player: number;
  /** Gaussian sigma in metres. */
  sigma: number;
}

export interface UiState {
  seed: string;
  home: FormationName;
  away: FormationName;
  playing: boolean;
  speed: number;
  cursor: number;
  frontier: number;
  finished: boolean;
  fastForwarding: boolean;
  stats: ReturnType<Match['sim']['stats']>;
  /** Distance covered per player in metres (index 0-10 home, 11-21 away). */
  distances: number[];
  events: MatchEvent[];
  eventMarks: { step: number; type: MatchEvent['type'] }[];
  heat: HeatSettings;
  heatSeconds: number;
  /** Peak density expressed as % of time spent within a 10 m x 10 m area. */
  heatPeakPct: number;
  showLines: boolean;
  reducedMotion: boolean;
}

const UI_INTERVAL_MS = 100;
const HEAT_INTERVAL_MS = 200;
const FF_BUDGET_MS = 10;

/**
 * Owns the match, the clock and the render loop. React only observes it through a throttled snapshot
 * (useSyncExternalStore); the 60 Hz work (clock -> simulation -> canvas) never goes through React state.
 */
export class MatchController {
  match: Match;
  readonly clock = new FixedStepClock();
  readonly heatTl = new HeatTimeline();
  heat: HeatSettings = { enabled: true, mode: 'team', team: 0, player: 9, sigma: 4 };
  showLines = true;
  readonly reducedMotion: boolean;
  heatCanvas: HTMLCanvasElement | null = null;
  heatReady = false;

  private seed: string;
  private home: FormationName;
  private away: FormationName;
  private speed = 1;
  private listeners = new Set<() => void>();
  private snap!: UiState;
  private raf = 0;
  private running = false;
  private draw: ((alpha: number, now: number) => void) | null = null;
  private lastAlpha = 1;
  private uiDirty = true;
  private lastUiAt = 0;
  private lastUiCursor = -1;
  private heatDirty = true;
  private lastHeatAt = -Infinity;
  private heatSeconds = 0;
  private heatPeak = 0;
  private fastForward = false;
  private resumeAfterScrub: boolean | null = null;
  private needsDraw = true;

  constructor(seed: string, home: FormationName, away: FormationName) {
    this.seed = seed;
    this.home = home;
    this.away = away;
    this.reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.match = new Match({ seed, home, away });
    this.clock.paused = this.reducedMotion;
    this.clock.speed = this.speed;
    this.rebuildSnapshot();
  }

  // ---- React binding ---------------------------------------------------------------------------
  subscribe = (cb: () => void): (() => void) => {
    this.listeners.add(cb);
    return () => { this.listeners.delete(cb); };
  };
  getSnapshot = (): UiState => this.snap;

  attachRenderer(draw: ((alpha: number, now: number) => void) | null): void {
    this.draw = draw;
    this.needsDraw = true;
  }
  requestRedraw(): void { this.needsDraw = true; }

  // ---- lifecycle -------------------------------------------------------------------------------
  start(): void {
    if (this.running) return;
    this.running = true;
    document.addEventListener('visibilitychange', this.onVisibility);
    this.clock.reset();
    this.raf = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  /** A hidden tab must neither run the match nor bank time: forget the last frame timestamp on both edges. */
  private onVisibility = () => {
    this.clock.reset();
    this.clock.clearAccumulator();
  };

  // ---- commands --------------------------------------------------------------------------------
  configure(seed: string, home: FormationName, away: FormationName): void {
    this.seed = seed;
    this.home = home;
    this.away = away;
    this.match = new Match({ seed, home, away });
    this.heatTl.clear();
    this.fastForward = false;
    this.resumeAfterScrub = null;
    this.clock.clearAccumulator();
    this.clock.reset();
    this.clock.paused = this.reducedMotion;
    this.heatDirty = true;
    this.lastHeatAt = -Infinity;
    this.invalidate();
  }

  play(): void {
    if (this.match.finished && this.match.cursor >= this.match.frontier) return;
    this.fastForward = false;
    this.clock.reset();
    this.clock.paused = false;
    this.invalidate();
  }

  pause(): void {
    this.clock.paused = true;
    this.fastForward = false;
    this.invalidate();
  }

  togglePlay(): void {
    if (this.clock.paused) this.play();
    else this.pause();
  }

  setSpeed(s: number): void {
    this.speed = s;
    this.clock.speed = s;
    this.invalidate();
  }

  seek(step: number): void {
    this.fastForward = false;
    this.match.seek(step);
    this.clock.clearAccumulator();
    this.lastAlpha = 1;
    this.heatDirty = true;
    this.lastHeatAt = -Infinity;
    this.invalidate();
  }

  seekBy(deltaSteps: number): void {
    this.seek(this.match.cursor + deltaSteps);
  }

  /** Called when a pointer drag on the timeline starts: freeze playback so the drag is deterministic. */
  beginScrub(): void {
    if (this.resumeAfterScrub !== null) return;
    this.resumeAfterScrub = !this.clock.paused;
    this.clock.paused = true;
  }

  endScrub(): void {
    if (this.resumeAfterScrub === null) return;
    const resume = this.resumeAfterScrub;
    this.resumeAfterScrub = null;
    if (resume) this.play();
    else this.invalidate();
  }

  /** Simulates (and records) the rest of the match in time-budgeted chunks, so the page never freezes. */
  simulateToFullTime(): void {
    this.match.seek(this.match.frontier);
    this.clock.paused = true;
    this.fastForward = true;
    this.invalidate();
  }

  setHeat(patch: Partial<HeatSettings>): void {
    this.heat = { ...this.heat, ...patch };
    this.heatDirty = true;
    this.lastHeatAt = -Infinity;
    this.invalidate();
  }

  setShowLines(v: boolean): void {
    this.showLines = v;
    this.invalidate();
  }

  /** Heatmap of the current selection and replay position as a 1050 x 680 PNG. */
  exportHeatPng(): Promise<{ blob: Blob; filename: string }> {
    this.refreshHeat(true);
    const r = this.heatTl.acc.query(this.heat);
    const heat = document.createElement('canvas');
    heat.width = GRID_W;
    heat.height = GRID_H;
    paintHeat(heat, r);
    const h = this.heat;
    const who = h.mode === 'player' ? `Player #${((h.player % 11) + 1)} (${h.player < 11 ? 'Home' : 'Away'})` : `${h.team === 0 ? 'Home' : 'Away'} ${h.mode === 'team' ? 'whole team' : 'in possession'}`;
    const caption = `${who} · sigma ${h.sigma.toFixed(1)} m`;
    const legend = `Seed "${this.seed}" · ${this.home} vs ${this.away} · 0:00-${formatClock(this.match.cursor)} · peak = ${(r.peak * 100).toFixed(1)}% of time per 100 m²`;
    const canvas = renderHeatPng(heat, caption, legend);
    const name = `heatmap-${this.seed.replace(/[^a-z0-9_-]+/gi, '_')}-${h.mode}-${h.mode === 'player' ? 'p' + h.player : h.team === 0 ? 'home' : 'away'}.png`;
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve({ blob, filename: name }) : reject(new Error('PNG export failed'))), 'image/png');
    });
  }

  // ---- internals -------------------------------------------------------------------------------
  private invalidate(): void {
    this.uiDirty = true;
    this.needsDraw = true;
  }

  private frame = (now: number) => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
    const m = this.match;
    let moved = false;
    if (this.fastForward) {
      const t0 = performance.now();
      while (!m.finished && performance.now() - t0 < FF_BUDGET_MS) m.advance(240);
      moved = true;
      this.lastAlpha = 1;
      if (m.finished) {
        this.fastForward = false;
        this.clock.reset();
      }
    } else {
      const t = this.clock.tick(now);
      if (t.steps > 0) {
        m.advance(t.steps);
        moved = true;
        if (m.finished) this.clock.paused = true;
      }
      this.lastAlpha = this.clock.paused ? 1 : t.alpha;
      if (!this.clock.paused) moved = true;
    }
    if (moved) this.needsDraw = true;

    if (this.heat.enabled && (this.heatDirty || moved) && now - this.lastHeatAt >= HEAT_INTERVAL_MS) {
      this.refreshHeat(false);
      this.lastHeatAt = now;
    }

    if (this.needsDraw && this.draw) {
      this.draw(this.lastAlpha, now);
      this.needsDraw = !this.clock.paused ? true : false;
    }

    if (this.uiDirty || (moved && now - this.lastUiAt >= UI_INTERVAL_MS && m.cursor !== this.lastUiCursor)) {
      this.lastUiAt = now;
      this.rebuildSnapshot();
      for (const l of this.listeners) l();
    }
  };

  private refreshHeat(force: boolean): void {
    const m = this.match;
    const changed = this.heatTl.sync(m, m.heatCountAtCursor);
    if (!force && !changed && !this.heatDirty) return;
    this.heatDirty = false;
    if (!this.heatCanvas) {
      this.heatCanvas = document.createElement('canvas');
      this.heatCanvas.width = GRID_W;
      this.heatCanvas.height = GRID_H;
    }
    const r = this.heatTl.acc.query(this.heat);
    paintHeat(this.heatCanvas, r);
    this.heatReady = true;
    this.heatSeconds = r.seconds;
    this.heatPeak = r.peak;
    this.needsDraw = true;
    this.uiDirty = true;
  }

  private rebuildSnapshot(): void {
    const m = this.match;
    const sim = m.sim;
    const events = m.eventsUpTo(m.cursor);
    const recent = events.slice(-80).reverse();
    this.lastUiCursor = m.cursor;
    this.snap = {
      seed: this.seed,
      home: this.home,
      away: this.away,
      playing: !this.clock.paused,
      speed: this.speed,
      cursor: m.cursor,
      frontier: m.frontier,
      finished: m.finished,
      fastForwarding: this.fastForward,
      stats: sim.stats(),
      distances: Array.from(sim.dist),
      events: recent,
      eventMarks: m.events.filter((e) => e.type === 'goal' || e.type === 'offence').map((e) => ({ step: e.step, type: e.type })),
      heat: this.heat,
      heatSeconds: this.heatSeconds,
      heatPeakPct: this.heatPeak * 100,
      showLines: this.showLines,
      reducedMotion: this.reducedMotion,
    };
    this.uiDirty = false;
  }
}

export function formatClock(step: number): string {
  const s = Math.floor(step / STEP_HZ);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const FULL_TIME_STEPS = MATCH_STEPS;
