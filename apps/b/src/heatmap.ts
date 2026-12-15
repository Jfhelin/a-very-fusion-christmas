import type { HeatSample, Team } from './simulation';

export const GRID_W = 53;
export const GRID_H = 34;
export const CELL_X = 105 / GRID_W;
export const CELL_Y = 68 / GRID_H;
export type HeatFilter = { team: Team; player: number | null; possessionOnly: boolean };

/** Occupancy seconds per cell: sampled on simulation ticks, never render frames. */
export function occupancy(samples: HeatSample[], tick: number, filter: HeatFilter) {
  const cells = new Float64Array(GRID_W * GRID_H);
  let seconds = 0;
  for (let i = 0; i < samples.length; i++) {
    const sample = samples[i];
    if (sample.tick >= tick) break;
    const duration = (Math.min(samples[i + 1]?.tick ?? tick, tick) - sample.tick) / 60;
    if (filter.possessionOnly && sample.possession !== filter.team) continue;
    seconds += duration;
    for (let id = filter.team * 11; id < (filter.team + 1) * 11; id++) {
      if (filter.player !== null && id !== filter.player) continue;
      const x = Math.min(GRID_W - 1, Math.max(0, Math.floor(sample.positions[id * 2] / CELL_X)));
      const y = Math.min(GRID_H - 1, Math.max(0, Math.floor(sample.positions[id * 2 + 1] / CELL_Y)));
      cells[y * GRID_W + x] += duration;
    }
  }
  const players = filter.player === null ? 11 : 1;
  if (seconds > 0) for (let i = 0; i < cells.length; i++) cells[i] /= seconds * players * CELL_X * CELL_Y;
  return cells;
}

/** Edge-renormalized, separable Gaussian. Sigma is meters; integrated density is 1. */
export function gaussian(cells: Float64Array, sigma: number) {
  if (!Number.isFinite(sigma) || sigma <= 0) throw new Error('Sigma must be positive meters');
  let input = cells;
  for (const axis of ['x', 'y'] as const) {
    const size = axis === 'x' ? GRID_W : GRID_H;
    const meters = axis === 'x' ? CELL_X : CELL_Y;
    const radius = Math.ceil(3 * sigma / meters);
    const output = new Float64Array(cells.length);
    for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
      const coordinate = axis === 'x' ? x : y;
      let sum = 0;
      for (let d = -radius; d <= radius; d++) if (coordinate + d >= 0 && coordinate + d < size) sum += Math.exp(-0.5 * (d * meters / sigma) ** 2);
      for (let d = -radius; d <= radius; d++) {
        if (coordinate + d < 0 || coordinate + d >= size) continue;
        const index = axis === 'x' ? y * GRID_W + x + d : (y + d) * GRID_W + x;
        output[index] += input[y * GRID_W + x] * Math.exp(-0.5 * (d * meters / sigma) ** 2) / sum;
      }
    }
    input = output;
  }
  return input;
}

export function heatmapCanvas(density: Float64Array): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = GRID_W; canvas.height = GRID_H;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(GRID_W, GRID_H);
  // Fixed density scale, not a per-frame maximum: comparable at every playback speed.
  for (let i = 0; i < density.length; i++) {
    const t = Math.min(1, density[i] * 650);
    image.data[i * 4] = Math.round(80 + 175 * t);
    image.data[i * 4 + 1] = Math.round(200 - 45 * t);
    image.data[i * 4 + 2] = 65;
    image.data[i * 4 + 3] = Math.round(Math.min(0.78, t) * 255);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
