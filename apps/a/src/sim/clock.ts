import { DT } from './constants';

export interface ClockOptions {
  /** Longest real-time gap (s) a single frame may account for. Longer gaps (hidden tab, stall) are dropped. */
  maxFrameDelta?: number;
  /** Hard cap on simulation steps per frame, whatever the speed. */
  maxStepsPerFrame?: number;
}

export interface Tick {
  /** Whole fixed steps to simulate this frame. */
  steps: number;
  /** Fraction of the next step already elapsed, for render interpolation, in [0, 1). */
  alpha: number;
}

/**
 * Fixed-timestep accumulator, decoupled from rendering.
 *
 * The simulation only ever advances by whole steps of 1/60 s. Anti-"spiral of death" measures:
 *  - the real frame delta is clamped before it is scaled by the speed multiplier,
 *  - the number of steps per frame is capped and any excess accumulator is discarded (not carried),
 *  - nothing accumulates while paused,
 *  - `reset()` (used on visibilitychange / resume) forgets the previous timestamp.
 */
export class FixedStepClock {
  speed = 1;
  paused = true;
  private acc = 0;
  private last: number | null = null;
  private readonly maxFrameDelta: number;
  private readonly maxSteps: number;

  constructor(opts: ClockOptions = {}) {
    this.maxFrameDelta = opts.maxFrameDelta ?? 0.1;
    this.maxSteps = opts.maxStepsPerFrame ?? 32;
  }

  /** Forget the previous frame time; the next tick will advance by zero. */
  reset(): void { this.last = null; }

  /** Drop the fractional remainder (after a seek the interpolation phase is meaningless). */
  clearAccumulator(): void { this.acc = 0; }

  /** Throw away time already accumulated, e.g. when a time budget was exceeded. */
  discard(): void { this.acc = 0; }

  tick(nowMs: number): Tick {
    const prev = this.last;
    this.last = nowMs;
    if (this.paused || prev === null) return { steps: 0, alpha: this.acc / DT };
    const real = Math.min(Math.max((nowMs - prev) / 1000, 0), this.maxFrameDelta);
    this.acc += real * this.speed;
    let steps = Math.floor(this.acc / DT + 1e-9);
    if (steps > this.maxSteps) {
      steps = this.maxSteps;
      this.acc = 0; // drop the backlog instead of chasing it
    } else {
      this.acc -= steps * DT;
      if (this.acc < 0) this.acc = 0;
    }
    return { steps, alpha: Math.min(this.acc / DT, 0.999999) };
  }
}
