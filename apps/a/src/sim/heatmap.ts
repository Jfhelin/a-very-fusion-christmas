import { HEAT_SAMPLE_DT, N_PLAYERS, PITCH_L, PITCH_W, TEAM_SIZE } from './constants';

/** Heatmap grid: 1 m x 1 m cells over the 105 x 68 m pitch. Cell (i, j) is centred at (i + 0.5, j + 0.5) m. */
export const GRID_W = PITCH_L;
export const GRID_H = PITCH_W;
export const CELL = 1;
const CELLS = GRID_W * GRID_H;

export type HeatMode = 'team' | 'player' | 'possession';

export interface HeatQuery {
  mode: HeatMode;
  /** Team for 'team' and 'possession'. */
  team: 0 | 1;
  /** Player index (0..21) for 'player'. */
  player: number;
  /** Gaussian standard deviation in metres. */
  sigma: number;
}

export interface HeatResult {
  /** Probability density in 1/m². Integrates to 1 over the pitch (sum * CELL²), or all zeros with no data. */
  density: Float32Array;
  /** Largest density value, for colour scaling only. */
  peak: number;
  /** Seconds of data behind the map. */
  seconds: number;
}

/** A source of 10 Hz position samples (sample k = positions at step k * HEAT_SAMPLE_INTERVAL). */
export interface HeatSamples {
  heatX: Float32Array;
  heatY: Float32Array;
  heatPoss: Int8Array;
}

/**
 * Time-weighted position histogram.
 *
 * Every sample adds `dt` seconds of dwell time to the cells around the player (bilinear splat, mass
 * conserving). The Gaussian kernel is applied afterwards, in metres, and the result is divided by the
 * total dwell time, so the final density depends neither on the sampling rate, nor on the render frame
 * rate, nor on playback speed: it is a function of where the players were and for how long.
 */
export class HeatAccumulator {
  /** Per player: seconds of dwell per cell. */
  readonly grids: Float32Array[] = Array.from({ length: N_PLAYERS }, () => new Float32Array(CELLS));
  /** Per player: dwell only while the player's team had possession. */
  readonly possGrids: Float32Array[] = Array.from({ length: N_PLAYERS }, () => new Float32Array(CELLS));
  /** Total sampled seconds, and seconds each team was in possession. */
  total = 0;
  possTotal: [number, number] = [0, 0];
  samples = 0;

  reset(): void {
    for (const g of this.grids) g.fill(0);
    for (const g of this.possGrids) g.fill(0);
    this.total = 0;
    this.possTotal = [0, 0];
    this.samples = 0;
  }

  copyFrom(o: HeatAccumulator): void {
    for (let i = 0; i < N_PLAYERS; i++) {
      this.grids[i].set(o.grids[i]);
      this.possGrids[i].set(o.possGrids[i]);
    }
    this.total = o.total;
    this.possTotal = [o.possTotal[0], o.possTotal[1]];
    this.samples = o.samples;
  }

  /** Add one sample of all 22 players, `dt` seconds long. possTeam: team with the ball (or -1 for none). */
  addSample(xs: ArrayLike<number>, ys: ArrayLike<number>, offset: number, possTeam: number, dt: number): void {
    for (let i = 0; i < N_PLAYERS; i++) {
      const x = xs[offset + i];
      const y = ys[offset + i];
      splat(this.grids[i], x, y, dt);
      if (possTeam === (i < TEAM_SIZE ? 0 : 1)) splat(this.possGrids[i], x, y, dt);
    }
    this.total += dt;
    if (possTeam === 0 || possTeam === 1) this.possTotal[possTeam] += dt;
    this.samples++;
  }

  /** Select, normalise and blur. Pure with respect to the accumulator. */
  query(q: HeatQuery): HeatResult {
    const raw = new Float64Array(CELLS);
    let seconds: number;
    let weight: number; // sum of (dwell seconds) represented in `raw`
    if (q.mode === 'player') {
      addInto(raw, this.grids[q.player]);
      seconds = this.total;
      weight = this.total;
    } else {
      const off = q.team * TEAM_SIZE;
      const src = q.mode === 'team' ? this.grids : this.possGrids;
      for (let k = 0; k < TEAM_SIZE; k++) addInto(raw, src[off + k]);
      seconds = q.mode === 'team' ? this.total : this.possTotal[q.team];
      weight = seconds * TEAM_SIZE;
    }
    const density = new Float32Array(CELLS);
    if (!(weight > 0)) return { density, peak: 0, seconds: 0 };
    const blurred = gaussianBlur(raw, q.sigma);
    const k = 1 / (weight * CELL * CELL);
    let peak = 0;
    for (let c = 0; c < CELLS; c++) {
      const v = blurred[c] * k;
      density[c] = v;
      if (v > peak) peak = v;
    }
    return { density, peak, seconds };
  }
}

function addInto(dst: Float64Array, src: Float32Array) {
  for (let c = 0; c < CELLS; c++) dst[c] += src[c];
}

/** Bilinear splat of `w` onto the four cells around (x, y) metres; edge cells absorb out-of-range weight. */
export function splat(grid: Float32Array, x: number, y: number, w: number): void {
  const fx = Math.min(Math.max(x / CELL - 0.5, 0), GRID_W - 1);
  const fy = Math.min(Math.max(y / CELL - 0.5, 0), GRID_H - 1);
  const i0 = Math.min(Math.floor(fx), GRID_W - 2);
  const j0 = Math.min(Math.floor(fy), GRID_H - 2);
  const tx = fx - i0;
  const ty = fy - j0;
  const o = j0 * GRID_W + i0;
  grid[o] += w * (1 - tx) * (1 - ty);
  grid[o + 1] += w * tx * (1 - ty);
  grid[o + GRID_W] += w * (1 - tx) * ty;
  grid[o + GRID_W + 1] += w * tx * ty;
}

/** Normalised 1-D Gaussian with sigma in metres, truncated at 3.5 sigma. Sums to exactly 1. */
export function gaussianKernel(sigma: number): Float64Array {
  const s = Math.max(sigma, 0.25);
  const r = Math.max(1, Math.ceil(3.5 * s / CELL));
  const k = new Float64Array(2 * r + 1);
  let sum = 0;
  for (let m = -r; m <= r; m++) {
    const d = m * CELL;
    const v = Math.exp(-(d * d) / (2 * s * s));
    k[m + r] = v;
    sum += v;
  }
  for (let m = 0; m < k.length; m++) k[m] /= sum;
  return k;
}

/**
 * Separable Gaussian blur with mirrored boundaries. With a symmetric, unit-sum kernel and
 * half-sample reflection the operator is doubly stochastic, so total mass is conserved exactly:
 * nothing leaks off the pitch.
 */
export function gaussianBlur(src: Float64Array, sigma: number): Float64Array {
  const k = gaussianKernel(sigma);
  const r = (k.length - 1) / 2;
  const tmp = new Float64Array(CELLS);
  const out = new Float64Array(CELLS);
  const reflect = (i: number, n: number) => {
    const p = 2 * n;
    let m = ((i % p) + p) % p;
    if (m >= n) m = p - 1 - m;
    return m;
  };
  const xi = new Int32Array(GRID_W + 2 * r);
  for (let i = -r; i < GRID_W + r; i++) xi[i + r] = reflect(i, GRID_W);
  const yi = new Int32Array(GRID_H + 2 * r);
  for (let j = -r; j < GRID_H + r; j++) yi[j + r] = reflect(j, GRID_H);
  for (let j = 0; j < GRID_H; j++) {
    const row = j * GRID_W;
    for (let i = 0; i < GRID_W; i++) {
      let a = 0;
      for (let m = 0; m < k.length; m++) a += k[m] * src[row + xi[i + m]];
      tmp[row + i] = a;
    }
  }
  for (let j = 0; j < GRID_H; j++) {
    for (let i = 0; i < GRID_W; i++) {
      let a = 0;
      for (let m = 0; m < k.length; m++) a += k[m] * tmp[yi[j + m] * GRID_W + i];
      out[j * GRID_W + i] = a;
    }
  }
  return out;
}

/** Total probability mass of a density map: should be 1. */
export function integrate(density: Float32Array): number {
  let s = 0;
  for (let c = 0; c < CELLS; c++) s += density[c];
  return s * CELL * CELL;
}

const CHECKPOINT_EVERY = 3000; // samples (5 min of match time)

/**
 * Keeps a HeatAccumulator in step with the replay cursor. Moving forward only adds samples.
 * Moving backward restores the nearest earlier checkpoint and replays at most CHECKPOINT_EVERY samples.
 * Samples are immutable once recorded, so the result for a given sample count is always identical.
 */
export class HeatTimeline {
  readonly acc = new HeatAccumulator();
  private checkpoints: HeatAccumulator[] = []; // checkpoints[c] holds the first c * CHECKPOINT_EVERY samples

  /** Make the accumulator contain exactly the first `count` samples of `src`. Returns true if it changed. */
  sync(src: HeatSamples, count: number): boolean {
    const acc = this.acc;
    if (acc.samples === count) return false;
    if (count < acc.samples) {
      const c = Math.min(Math.floor(count / CHECKPOINT_EVERY), this.checkpoints.length - 1);
      if (c >= 0) acc.copyFrom(this.checkpoints[c]);
      else acc.reset();
    }
    while (acc.samples < count) {
      const k = acc.samples;
      if (k % CHECKPOINT_EVERY === 0 && !this.checkpoints[k / CHECKPOINT_EVERY]) {
        const cp = new HeatAccumulator();
        cp.copyFrom(acc);
        this.checkpoints[k / CHECKPOINT_EVERY] = cp;
      }
      acc.addSample(src.heatX, src.heatY, k * N_PLAYERS, src.heatPoss[k], HEAT_SAMPLE_DT);
    }
    return true;
  }

  clear(): void {
    this.acc.reset();
    this.checkpoints = [];
  }
}

/** Colour ramp for the overlay (dark transparent -> teal -> yellow -> red), t in [0,1]. Returns RGBA bytes. */
export function heatColor(t: number, out: Uint8ClampedArray, o: number): void {
  const v = Math.min(Math.max(t, 0), 1);
  const stops = [
    [0.0, 20, 30, 90, 0],
    [0.15, 30, 90, 200, 90],
    [0.4, 30, 200, 170, 160],
    [0.7, 250, 220, 60, 205],
    [1.0, 255, 70, 50, 235],
  ];
  let a = stops[0];
  let b = stops[stops.length - 1];
  for (let s = 0; s < stops.length - 1; s++) {
    if (v >= stops[s][0] && v <= stops[s + 1][0]) { a = stops[s]; b = stops[s + 1]; break; }
  }
  const f = b[0] === a[0] ? 0 : (v - a[0]) / (b[0] - a[0]);
  for (let c = 0; c < 4; c++) out[o + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
}
