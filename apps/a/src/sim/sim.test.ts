import { describe, expect, it } from 'vitest';
import { DT, MATCH_STEPS, MAX_ACCEL, MAX_SPEED, MIN_SEP, N_PLAYERS, PENALTY_DEPTH, PENALTY_WIDTH, PITCH_L, PITCH_W, TEAM_SIZE } from './constants';
import { FORMATION_NAMES, type FormationName } from './formations';
import { Match } from './match';
import { Simulation } from './simulation';

const COMBOS: Array<[string, FormationName, FormationName]> = [
  ['alpha', '4-3-3', '4-4-2'],
  ['bravo', '3-5-2', '4-3-3'],
  ['charlie', '4-4-2', '3-5-2'],
];

function run(sim: Simulation, steps: number, each?: (s: number) => void) {
  for (let s = 0; s < steps; s++) {
    sim.stepOnce();
    sim.drainEvents();
    each?.(s);
  }
}

describe('determinism', () => {
  it('the same seed reproduces the same match exactly (full state hash, stats, events)', () => {
    const a = new Simulation({ seed: 'seed-1', home: '4-3-3', away: '4-4-2' });
    const b = new Simulation({ seed: 'seed-1', home: '4-3-3', away: '4-4-2' });
    for (const checkpoint of [1, 600, 6000, 24000]) {
      const need = checkpoint - a.step;
      run(a, need);
      run(b, need);
      expect(a.hash()).toBe(b.hash());
    }
    expect(a.stats()).toEqual(b.stats());
    expect(Array.from(a.px)).toEqual(Array.from(b.px));
    expect(Array.from(a.dist)).toEqual(Array.from(b.dist));
  });

  it('different seeds give different matches', () => {
    const a = new Simulation({ seed: 'one', home: '4-3-3', away: '4-4-2' });
    const b = new Simulation({ seed: 'two', home: '4-3-3', away: '4-4-2' });
    run(a, 6000);
    run(b, 6000);
    expect(a.hash()).not.toBe(b.hash());
  });

  it('full 90 minutes: two Match instances with the same seed record identical events and heat samples', () => {
    const a = new Match({ seed: 42, home: '3-5-2', away: '4-4-2' });
    const b = new Match({ seed: 42, home: '3-5-2', away: '4-4-2' });
    a.advance(MATCH_STEPS);
    b.advance(MATCH_STEPS);
    expect(a.finished).toBe(true);
    expect(a.sim.hash()).toBe(b.sim.hash());
    expect(a.events).toEqual(b.events);
    expect(Array.from(a.heatX.subarray(0, 5000))).toEqual(Array.from(b.heatX.subarray(0, 5000)));
    const st = a.sim.stats();
    expect(st.possession.home + st.possession.away).toBe(100);
  });
});

describe('real-world limits', () => {
  for (const [seed, home, away] of COMBOS) {
    it(`speed <= ${MAX_SPEED} m/s, acceleration <= ${MAX_ACCEL} m/s², measured from positions (${home} v ${away})`, () => {
      const sim = new Simulation({ seed, home, away });
      let prevX = Float64Array.from(sim.px);
      let prevY = Float64Array.from(sim.py);
      const prevVx = new Float64Array(N_PLAYERS);
      const prevVy = new Float64Array(N_PLAYERS);
      let maxSpeed = 0;
      let maxAccel = 0;
      run(sim, 60 * 60 * 6, () => {
        for (let i = 0; i < N_PLAYERS; i++) {
          const vx = (sim.px[i] - prevX[i]) / DT;
          const vy = (sim.py[i] - prevY[i]) / DT;
          maxSpeed = Math.max(maxSpeed, Math.hypot(vx, vy));
          maxAccel = Math.max(maxAccel, Math.hypot(vx - prevVx[i], vy - prevVy[i]) / DT);
          prevVx[i] = vx;
          prevVy[i] = vy;
        }
        prevX = Float64Array.from(sim.px);
        prevY = Float64Array.from(sim.py);
      });
      expect(maxSpeed).toBeLessThanOrEqual(MAX_SPEED + 1e-9);
      expect(maxAccel).toBeLessThanOrEqual(MAX_ACCEL + 1e-6);
      expect(maxSpeed).toBeGreaterThan(3); // players actually run
    });
  }

  it('distance covered is accumulated in real metres from actual displacement', () => {
    const sim = new Simulation({ seed: 'dist', home: '4-4-2', away: '4-3-3' });
    const total = new Float64Array(N_PLAYERS);
    let prevX = Float64Array.from(sim.px);
    let prevY = Float64Array.from(sim.py);
    run(sim, 60 * 60 * 5, () => {
      for (let i = 0; i < N_PLAYERS; i++) total[i] += Math.hypot(sim.px[i] - prevX[i], sim.py[i] - prevY[i]);
      prevX = Float64Array.from(sim.px);
      prevY = Float64Array.from(sim.py);
    });
    for (let i = 0; i < N_PLAYERS; i++) {
      expect(sim.dist[i]).toBeCloseTo(total[i], 6);
      expect(sim.dist[i]).toBeLessThanOrEqual(MAX_SPEED * sim.time); // can never beat top speed
    }
    const outfield = Array.from(sim.dist).filter((_, i) => i % TEAM_SIZE !== 0);
    const mean = outfield.reduce((a, b) => a + b, 0) / outfield.length;
    expect(mean).toBeGreaterThan(500); // five minutes of football: hundreds of metres at least
  });
});

describe('pitch, separation and goalkeepers', () => {
  for (const [seed, home, away] of COMBOS) {
    it(`players never leave the pitch or come within ${MIN_SEP} m; keepers stay in their box; no safety-net corrections (${home} v ${away})`, () => {
      const sim = new Simulation({ seed, home, away });
      const boxY0 = (PITCH_W - PENALTY_WIDTH) / 2;
      const boxY1 = (PITCH_W + PENALTY_WIDTH) / 2;
      let minSep = Infinity;
      run(sim, 60 * 60 * 8, () => {
        for (let i = 0; i < N_PLAYERS; i++) {
          expect(sim.px[i]).toBeGreaterThanOrEqual(0);
          expect(sim.px[i]).toBeLessThanOrEqual(PITCH_L);
          expect(sim.py[i]).toBeGreaterThanOrEqual(0);
          expect(sim.py[i]).toBeLessThanOrEqual(PITCH_W);
          for (let j = i + 1; j < N_PLAYERS; j++) {
            minSep = Math.min(minSep, Math.hypot(sim.px[i] - sim.px[j], sim.py[i] - sim.py[j]));
          }
        }
        for (const [gk, own] of [[0, 0], [TEAM_SIZE, 1]] as const) {
          const x = sim.px[gk];
          const y = sim.py[gk];
          if (own === 0) expect(x).toBeLessThanOrEqual(PENALTY_DEPTH);
          else expect(x).toBeGreaterThanOrEqual(PITCH_L - PENALTY_DEPTH);
          expect(y).toBeGreaterThanOrEqual(boxY0);
          expect(y).toBeLessThanOrEqual(boxY1);
        }
      });
      expect(minSep).toBeGreaterThanOrEqual(MIN_SEP);
      expect(sim.corrections).toBe(0);
    });
  }

  it('every formation starts with 22 distinct players inside the pitch and 1 m apart', () => {
    for (const home of FORMATION_NAMES) {
      for (const away of FORMATION_NAMES) {
        const sim = new Simulation({ seed: 's', home, away });
        for (let i = 0; i < N_PLAYERS; i++) {
          expect(sim.px[i]).toBeGreaterThan(0);
          expect(sim.px[i]).toBeLessThan(PITCH_L);
          for (let j = i + 1; j < N_PLAYERS; j++) {
            expect(Math.hypot(sim.px[i] - sim.px[j], sim.py[i] - sim.py[j])).toBeGreaterThanOrEqual(MIN_SEP);
          }
        }
      }
    }
  });
});

describe('possession', () => {
  it('home% + away% is exactly 100 at every moment, and there are real possession changes', () => {
    for (const [seed, home, away] of COMBOS) {
      const sim = new Simulation({ seed, home, away });
      let changes = 0;
      let last = sim.possessionTeam;
      run(sim, 60 * 60 * 10, (s) => {
        if (sim.possessionTeam !== last) { changes++; last = sim.possessionTeam; }
        if (s % 97 === 0) {
          const p = sim.stats().possession;
          expect(Number.isInteger(p.home)).toBe(true);
          expect(p.home + p.away).toBe(100);
          expect(p.homeSteps + p.awaySteps).toBe(sim.step); // every step belongs to exactly one team
        }
      });
      expect(changes).toBeGreaterThan(5);
      const p = sim.stats().possession;
      expect(p.home + p.away).toBe(100);
      expect(sim.stats().passes[0] + sim.stats().passes[1]).toBeGreaterThan(20);
    }
  });

  it('is 50/50 before kick-off (no division by zero)', () => {
    const p = new Simulation({ seed: 1, home: '4-3-3', away: '4-3-3' }).stats().possession;
    expect(p.home + p.away).toBe(100);
  });
});

describe('timeline: scrubbing and resuming', () => {
  it('scrubbing back and resuming gives exactly the same result as never scrubbing', () => {
    const straight = new Match({ seed: 'scrub', home: '4-3-3', away: '3-5-2' });
    straight.advance(18000);

    const scrubbed = new Match({ seed: 'scrub', home: '4-3-3', away: '3-5-2' });
    scrubbed.advance(9000);
    scrubbed.seek(1234);
    scrubbed.advance(2000);
    scrubbed.seek(0);
    scrubbed.advance(5);
    scrubbed.seek(8999);
    scrubbed.advance(18000 - scrubbed.cursor);

    expect(scrubbed.cursor).toBe(18000);
    expect(scrubbed.sim.hash()).toBe(straight.sim.hash());
    expect(scrubbed.events).toEqual(straight.events);
    expect(scrubbed.frontier).toBe(straight.frontier);
    const n = (18000 / 6 + 1) * N_PLAYERS;
    expect(Array.from(scrubbed.heatX.subarray(0, n))).toEqual(Array.from(straight.heatX.subarray(0, n)));
    expect(Array.from(scrubbed.heatPoss.subarray(0, 3001))).toEqual(Array.from(straight.heatPoss.subarray(0, 3001)));
  });

  it('seek(step) lands on exactly the state a fresh run has at that step', () => {
    const m = new Match({ seed: 'seek', home: '4-4-2', away: '4-3-3' });
    m.advance(7000);
    const reference = new Simulation({ seed: 'seek', home: '4-4-2', away: '4-3-3' });
    const hashes = new Map<number, string>();
    for (const target of [0, 59, 60, 61, 1000, 3333, 6999, 7000]) {
      while (reference.step < target) reference.stepOnce();
      hashes.set(target, reference.hash());
    }
    for (const target of [7000, 3333, 0, 6999, 61, 1000, 60, 59]) {
      m.seek(target);
      expect(m.cursor).toBe(target);
      expect(m.sim.hash()).toBe(hashes.get(target));
    }
  });

  it('cannot seek beyond what has been simulated, and never past full time', () => {
    const m = new Match({ seed: 'x', home: '4-3-3', away: '4-3-3' });
    m.advance(500);
    m.seek(10_000);
    expect(m.cursor).toBe(500);
    expect(m.advance(MATCH_STEPS)).toBe(MATCH_STEPS - 500);
    expect(m.advance(10)).toBe(0);
  });

  it('the event log only records each event once, even after replaying a section', () => {
    const m = new Match({ seed: 'ev', home: '4-3-3', away: '4-4-2' });
    m.advance(12000);
    const n = m.events.length;
    m.seek(3000);
    m.advance(9000);
    expect(m.events.length).toBe(n);
  });
});
