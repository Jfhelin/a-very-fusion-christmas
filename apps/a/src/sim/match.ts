import { HEAT_SAMPLE_INTERVAL, KEYFRAME_INTERVAL, MATCH_STEPS, MAX_HEAT_SAMPLES, N_PLAYERS } from './constants';
import { Simulation, type MatchConfig, type MatchEvent } from './simulation';

/**
 * A recorded match: the simulation plus everything needed to scrub through it.
 *
 * The simulation is a pure function of (config, step count), so history is just
 *  - keyframes: full state snapshots once per second of match time (random access in <= 59 steps),
 *  - heat samples: 10 Hz positions, recorded once, the first time a step is simulated,
 *  - an event log, recorded once.
 * `seek()` restores a keyframe and re-simulates (without recording). `advance()` records only
 * steps beyond the `frontier`, so scrubbing back and resuming reproduces exactly the same match
 * as never scrubbing.
 */
export class Match {
  readonly config: MatchConfig;
  readonly sim: Simulation;
  private keyframes: Float64Array[] = [];
  /** Highest step that has ever been simulated. */
  private frontierStep = 0;
  readonly events: MatchEvent[] = [];

  /** Heat samples: sample k holds the positions at step k * HEAT_SAMPLE_INTERVAL. */
  readonly heatX = new Float32Array((MAX_HEAT_SAMPLES + 1) * N_PLAYERS);
  readonly heatY = new Float32Array((MAX_HEAT_SAMPLES + 1) * N_PLAYERS);
  readonly heatPoss = new Int8Array(MAX_HEAT_SAMPLES + 1);
  private heatRecorded = 0;

  constructor(config: MatchConfig) {
    this.config = config;
    this.sim = new Simulation(config);
    this.keyframes.push(this.sim.snapshot());
    this.recordHeat();
    this.events.push(...this.sim.drainEvents());
  }

  get cursor(): number { return this.sim.step; }
  get frontier(): number { return this.frontierStep; }
  get finished(): boolean { return this.sim.step >= MATCH_STEPS; }
  /** Number of heat samples that exist at or before the cursor. */
  get heatCountAtCursor(): number { return Math.floor(this.sim.step / HEAT_SAMPLE_INTERVAL) + 1; }
  get heatRecordedCount(): number { return this.heatRecorded; }

  /** Advance by up to n steps (never past full time). Returns how many steps were taken. */
  advance(n: number): number {
    const sim = this.sim;
    let done = 0;
    while (done < n && sim.step < MATCH_STEPS) {
      sim.stepOnce();
      done++;
      const s = sim.step;
      if (s > this.frontierStep) {
        this.frontierStep = s;
        if (s % KEYFRAME_INTERVAL === 0) this.keyframes.push(sim.snapshot());
        if (s % HEAT_SAMPLE_INTERVAL === 0) this.recordHeat();
        const ev = sim.drainEvents();
        for (let i = 0; i < ev.length; i++) this.events.push(ev[i]);
      } else {
        sim.drainEvents();
      }
    }
    return done;
  }

  /** Jump to any step in [0, frontier]. The state is bit-identical to what the first pass produced. */
  seek(step: number): void {
    const target = Math.max(0, Math.min(Math.round(step), this.frontierStep));
    const k = Math.floor(target / KEYFRAME_INTERVAL);
    this.sim.restore(this.keyframes[k]);
    const rest = target - k * KEYFRAME_INTERVAL;
    if (rest > 0) this.advance(rest);
    this.sim.drainEvents();
    // Interpolation state: no motion to interpolate after a jump.
    this.sim.restore(this.sim.snapshot());
  }

  /** Events recorded at or before the given step, newest last. */
  eventsUpTo(step: number): MatchEvent[] {
    let hi = this.events.length;
    while (hi > 0 && this.events[hi - 1].step > step) hi--;
    return this.events.slice(0, hi);
  }

  private recordHeat() {
    const k = this.heatRecorded;
    if (k > MAX_HEAT_SAMPLES) return;
    const sim = this.sim;
    const o = k * N_PLAYERS;
    for (let i = 0; i < N_PLAYERS; i++) {
      this.heatX[o + i] = sim.px[i];
      this.heatY[o + i] = sim.py[i];
    }
    this.heatPoss[k] = sim.possessionTeam;
    this.heatRecorded = k + 1;
  }
}

export type { MatchConfig, MatchEvent };
