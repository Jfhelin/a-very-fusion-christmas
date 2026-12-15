import { describe, expect, it } from 'vitest';
import { HEAT_SAMPLE_DT, N_PLAYERS, TEAM_SIZE } from './constants';
import { FixedStepClock } from './clock';
import { GRID_H, GRID_W, HeatAccumulator, HeatTimeline, integrate, type HeatMode, type HeatSamples } from './heatmap';
import { Match } from './match';

const MODES: HeatMode[] = ['team', 'player', 'possession'];

function playedMatch(seed: string, steps: number): Match {
  const m = new Match({ seed, home: '4-3-3', away: '4-4-2' });
  m.advance(steps);
  return m;
}

function accFrom(src: HeatSamples, count: number, rate = 1): HeatAccumulator {
  // `rate` > 1 repeats every sample, imitating a faster sampler with a proportionally smaller dt.
  const acc = new HeatAccumulator();
  for (let k = 0; k < count; k++) for (let r = 0; r < rate; r++) acc.addSample(src.heatX, src.heatY, k * N_PLAYERS, src.heatPoss[k], HEAT_SAMPLE_DT / rate);
  return acc;
}

describe('heatmap normalisation', () => {
  const m = playedMatch('heat', 60 * 60 * 3);
  const count = m.heatCountAtCursor;

  it('integrates to exactly 1 (per m²) for every mode and every sigma', () => {
    const acc = accFrom(m, count);
    for (const mode of MODES) {
      for (const sigma of [0.5, 2, 4, 8]) {
        const r = acc.query({ mode, team: 0, player: 9, sigma });
        expect(r.seconds).toBeGreaterThan(0);
        expect(integrate(r.density)).toBeCloseTo(1, 4);
        expect(r.density.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
      }
    }
    const away = acc.query({ mode: 'possession', team: 1, player: 0, sigma: 3 });
    expect(integrate(away.density)).toBeCloseTo(1, 4);
  });

  it('does not depend on the sampling rate (10 Hz vs 20 Hz vs 40 Hz of the same trajectory)', () => {
    const a = accFrom(m, count, 1).query({ mode: 'team', team: 0, player: 0, sigma: 3 });
    for (const rate of [2, 4]) {
      const b = accFrom(m, count, rate).query({ mode: 'team', team: 0, player: 0, sigma: 3 });
      let maxDiff = 0;
      for (let i = 0; i < a.density.length; i++) maxDiff = Math.max(maxDiff, Math.abs(a.density[i] - b.density[i]));
      expect(maxDiff).toBeLessThan(a.peak * 1e-4);
    }
  });

  it('is the same however the match was played back: 1x, 4x, paused-and-resumed, scrubbed', () => {
    const steps = 60 * 60 * 2;
    const heatAt = (match: Match) => {
      const tl = new HeatTimeline();
      tl.sync(match, match.heatCountAtCursor);
      return tl.acc.query({ mode: 'team', team: 1, player: 0, sigma: 3 }).density;
    };
    const run = (speed: number, frameMs: number, pausePeriod = 0) => {
      const match = new Match({ seed: 'speed', home: '3-5-2', away: '4-3-3' });
      const clock = new FixedStepClock();
      clock.speed = speed;
      clock.paused = false;
      let t = 1000;
      let frame = 0;
      clock.tick(t);
      while (match.cursor < steps) {
        t += frameMs;
        frame++;
        clock.paused = pausePeriod > 0 && frame % pausePeriod < pausePeriod / 2;
        const { steps: n } = clock.tick(t);
        match.advance(Math.min(n, steps - match.cursor));
      }
      return match;
    };
    const base = run(1, 1000 / 60);
    const fast = run(4, 1000 / 30);
    const paused = run(2, 1000 / 144, 50);
    const scrubbed = run(1, 1000 / 60);
    scrubbed.seek(1234);
    scrubbed.seek(steps);
    const ref = heatAt(base);
    for (const other of [fast, paused, scrubbed]) {
      expect(other.sim.hash()).toBe(base.sim.hash());
      const d = heatAt(other);
      for (let i = 0; i < ref.length; i++) if (d[i] !== ref[i]) throw new Error(`heat differs at cell ${i}`);
    }
  });

  it('HeatTimeline: scrubbing back and forth equals a one-shot accumulation, exactly', () => {
    const long = playedMatch('timeline', 60 * 60 * 14); // > 3000 samples, so checkpoints are used
    const total = long.heatCountAtCursor;
    const tl = new HeatTimeline();
    const q = { mode: 'team' as const, team: 0 as const, player: 0, sigma: 3 };
    tl.sync(long, total);
    tl.sync(long, 4000);
    tl.sync(long, 100);
    tl.sync(long, 3000);
    tl.sync(long, total - 5);
    tl.sync(long, 4321);
    const got = tl.acc.query(q).density;
    const want = accFrom(long, 4321).query(q).density;
    expect(tl.acc.samples).toBe(4321);
    for (let i = 0; i < want.length; i++) if (got[i] !== want[i]) throw new Error(`differs at ${i}`);
  });

  it('empty data gives an all-zero map without NaN', () => {
    const r = new HeatAccumulator().query({ mode: 'team', team: 0, player: 0, sigma: 3 });
    expect(r.peak).toBe(0);
    expect(r.density.every((v) => v === 0)).toBe(true);
  });
});

describe('heatmap shape', () => {
  const xs = new Float32Array(N_PLAYERS).fill(10);
  const ys = new Float32Array(N_PLAYERS).fill(10);

  it('a stationary player gives a Gaussian in metres: peak 1/(2πσ²) and exp(-1/2) at one σ', () => {
    xs[4] = 52.5;
    ys[4] = 34;
    const acc = new HeatAccumulator();
    for (let k = 0; k < 50; k++) acc.addSample(xs, ys, 0, 0, HEAT_SAMPLE_DT);
    const sigma = 5;
    const r = acc.query({ mode: 'player', team: 0, player: 4, sigma });
    const at = (x: number, y: number) => r.density[Math.floor(y) * GRID_W + Math.floor(x)];
    // Cell (52, 33) is centred at (52.5, 33.5); the sample sits at (52.5, 34), between cell rows 33 and 34.
    const centre = (at(52, 33) + at(52, 34)) / 2;
    expect(centre / (1 / (2 * Math.PI * sigma * sigma))).toBeCloseTo(1, 1);
    const oneSigma = (at(57, 33) + at(57, 34)) / 2;
    expect(oneSigma / centre).toBeCloseTo(Math.exp(-0.5), 1);
    expect(integrate(r.density)).toBeCloseTo(1, 4);
  });

  it('a wider sigma lowers the peak and keeps the mass', () => {
    const acc = new HeatAccumulator();
    acc.addSample(xs, ys, 0, 0, 0.1);
    const narrow = acc.query({ mode: 'player', team: 0, player: 0, sigma: 2 });
    const wide = acc.query({ mode: 'player', team: 0, player: 0, sigma: 6 });
    expect(wide.peak).toBeLessThan(narrow.peak);
    expect(integrate(wide.density)).toBeCloseTo(1, 4);
  });

  it('team mode averages the 11 players of that team only; single player mode isolates one player', () => {
    const px = new Float32Array(N_PLAYERS);
    const py = new Float32Array(N_PLAYERS);
    for (let i = 0; i < N_PLAYERS; i++) { px[i] = i < TEAM_SIZE ? 20 : 80; py[i] = 34; }
    const acc = new HeatAccumulator();
    for (let k = 0; k < 20; k++) acc.addSample(px, py, 0, 0, HEAT_SAMPLE_DT);
    const home = acc.query({ mode: 'team', team: 0, player: 0, sigma: 2 });
    const away = acc.query({ mode: 'team', team: 1, player: 0, sigma: 2 });
    const mass = (d: Float32Array, x0: number, x1: number) => {
      let s = 0;
      for (let y = 0; y < GRID_H; y++) for (let x = x0; x < x1; x++) s += d[y * GRID_W + x];
      return s;
    };
    expect(mass(home.density, 0, 52)).toBeGreaterThan(0.999);
    expect(mass(away.density, 52, GRID_W)).toBeGreaterThan(0.999);
    const single = acc.query({ mode: 'player', team: 0, player: 15, sigma: 2 });
    expect(mass(single.density, 52, GRID_W)).toBeGreaterThan(0.999);
  });

  it('possession-only counts a team\'s dwell only while that team has the ball', () => {
    const px = new Float32Array(N_PLAYERS);
    const py = new Float32Array(N_PLAYERS).fill(34);
    const acc = new HeatAccumulator();
    // Home in possession while standing at x = 25; later away has it while home stands at x = 75.
    for (let k = 0; k < 30; k++) { px.fill(25); acc.addSample(px, py, 0, 0, HEAT_SAMPLE_DT); }
    for (let k = 0; k < 70; k++) { px.fill(75); acc.addSample(px, py, 0, 1, HEAT_SAMPLE_DT); }
    const poss = acc.query({ mode: 'possession', team: 0, player: 0, sigma: 2 });
    const all = acc.query({ mode: 'team', team: 0, player: 0, sigma: 2 });
    let left = 0, leftAll = 0;
    for (let y = 0; y < GRID_H; y++) for (let x = 0; x < 52; x++) { left += poss.density[y * GRID_W + x]; leftAll += all.density[y * GRID_W + x]; }
    expect(left).toBeGreaterThan(0.999);
    expect(leftAll).toBeCloseTo(0.3, 2);
    expect(poss.seconds).toBeCloseTo(30 * HEAT_SAMPLE_DT, 6);
  });
});
