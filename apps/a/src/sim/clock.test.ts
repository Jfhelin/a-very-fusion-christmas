import { describe, expect, it } from 'vitest';
import { DT } from './constants';
import { FixedStepClock } from './clock';
import { Simulation } from './simulation';

const FRAME = 1000 / 60;

function runClock(speed: number, frameMs: number, seconds: number): number {
  const c = new FixedStepClock();
  c.speed = speed;
  c.paused = false;
  let t = 5000;
  c.tick(t);
  let steps = 0;
  const end = t + seconds * 1000;
  while (t < end) {
    t += frameMs;
    steps += c.tick(t).steps;
  }
  return steps;
}

describe('fixed-step clock', () => {
  it('advances ~60 steps per real second at 1x, whatever the frame rate', () => {
    for (const ms of [FRAME, 1000 / 144, 1000 / 30, 1000 / 24]) {
      expect(Math.abs(runClock(1, ms, 10) - 600)).toBeLessThanOrEqual(2);
    }
  });

  it('runs 4x as fast at 4x speed (240 steps per second) without bursts', () => {
    expect(Math.abs(runClock(4, FRAME, 10) - 2400)).toBeLessThanOrEqual(4);
    const c = new FixedStepClock();
    c.speed = 4;
    c.paused = false;
    c.tick(0);
    let max = 0;
    for (let i = 1; i <= 120; i++) max = Math.max(max, c.tick(i * FRAME).steps);
    expect(max).toBeLessThanOrEqual(5);
  });

  it('never advances while paused, and does not burst when resumed', () => {
    const c = new FixedStepClock();
    c.paused = false;
    c.tick(0);
    c.tick(FRAME);
    c.paused = true;
    let total = 0;
    for (let i = 2; i < 600; i++) total += c.tick(i * FRAME).steps; // 10 s paused
    expect(total).toBe(0);
    c.paused = false;
    expect(c.tick(600 * FRAME).steps).toBeLessThanOrEqual(2);
  });

  it('a long stall (hidden tab, debugger) is clamped: no spiral of death', () => {
    const c = new FixedStepClock();
    c.paused = false;
    c.tick(0);
    expect(c.tick(60_000).steps).toBeLessThanOrEqual(6); // 0.1 s clamp
    c.speed = 4;
    expect(c.tick(120_000).steps).toBeLessThanOrEqual(24);
    expect(c.tick(120_000 + FRAME).steps).toBeLessThanOrEqual(5); // recovers immediately
  });

  it('reset() after a visibility change makes the next frame advance by zero', () => {
    const c = new FixedStepClock();
    c.paused = false;
    c.tick(0);
    c.reset();
    expect(c.tick(30_000).steps).toBe(0);
  });

  it('caps steps per frame and drops the backlog rather than chasing it', () => {
    const c = new FixedStepClock({ maxFrameDelta: 10, maxStepsPerFrame: 8 });
    c.paused = false;
    c.tick(0);
    expect(c.tick(5000).steps).toBe(8);
    expect(c.tick(5000 + FRAME).steps).toBeLessThanOrEqual(2);
  });

  it('alpha stays in [0, 1)', () => {
    const c = new FixedStepClock();
    c.paused = false;
    c.tick(0);
    for (let i = 1; i < 500; i++) {
      const { alpha } = c.tick(i * 7.3);
      expect(alpha).toBeGreaterThanOrEqual(0);
      expect(alpha).toBeLessThan(1);
    }
  });

  it('the simulated match is identical at any frame rate and speed (same step count => same hash)', () => {
    const target = 3000;
    const hashes = new Set<string>();
    for (const [speed, ms] of [[1, FRAME], [4, 1000 / 30], [0.5, 1000 / 144], [2, 1000 / 24]] as const) {
      const sim = new Simulation({ seed: 'clock', home: '4-4-2', away: '3-5-2' });
      const c = new FixedStepClock();
      c.speed = speed;
      c.paused = false;
      let t = 0;
      c.tick(t);
      while (sim.step < target) {
        t += ms;
        const n = Math.min(c.tick(t).steps, target - sim.step);
        for (let i = 0; i < n; i++) sim.stepOnce();
      }
      hashes.add(sim.hash());
    }
    expect(hashes.size).toBe(1);
    expect(DT).toBeCloseTo(1 / 60, 12);
  });
});
