import { describe, expect, it } from 'vitest';
import {
  DT, FixedClock, MAX_ACCELERATION, MAX_SPEED, Replay, cloneState, createMatch, isOffsidePosition,
  magnitude, offsideLine, offsideOffence, possessionPercent, step,
  type Formation, type OffsidePhase, type State, type Team,
} from './simulation';
import { CELL_X, CELL_Y, gaussian, occupancy, type HeatFilter } from './heatmap';

function advance(state: State, ticks: number) { for (let i = 0; i < ticks; i++) step(state); return state; }

describe('seeded match and replay', () => {
  it('reproduces all positions, passes, possession, RNG and events exactly', () => {
    const first = advance(createMatch('repeatable'), 18000);
    const second = advance(createMatch('repeatable'), 18000);
    expect(second).toEqual(first);
    expect(advance(createMatch('different'), 18000)).not.toEqual(first);
    expect(first.passes[0] + first.passes[1]).toBeGreaterThan(20);
    expect(first.possessionTicks.every(n => n > 0)).toBe(true);
  });
  it('reconstructs any tick and reproduces the same future after seeking', () => {
    const replay = new Replay('scrub', '4-3-3');
    for (let i = 0; i < 1800; i++) replay.advance();
    const original = cloneState(replay.head);
    const samples = structuredClone(replay.samples);
    replay.seek(713);
    expect(replay.current).toEqual(advance(createMatch('scrub'), 713));
    for (let i = 713; i < 2400; i++) replay.advance();
    expect(replay.current).toEqual(advance(createMatch('scrub'), 2400));
    expect(replay.samples.slice(0, samples.length)).toEqual(samples);
    replay.seek(1800);
    expect(replay.current).toEqual(original);
    replay.seek(0);
    expect(replay.current).toEqual(createMatch('scrub'));
  });
});

describe.each<Formation>(['4-3-3', '4-4-2', '3-5-2'])('%s physical invariants', formation => {
  it('keeps 22 players inside bounds, separated, and under speed/acceleration caps', () => {
    for (const seed of ['constraints', 'another-seed']) {
      const state = createMatch(seed, formation);
      expect(state.players).toHaveLength(22);
      let maxSpeed = 0, maxAcceleration = 0, maxStepSpeed = 0, distanceError = 0;
      let minSeparation = Infinity, insidePitch = true, keepersInside = true, possessionCorrect = true;
      for (let tick = 0; tick < 7200; tick++) {
        const previous = state.players.map(p => ({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, distance: p.distance }));
        step(state);
        for (const p of state.players) {
          maxSpeed = Math.max(maxSpeed, magnitude(p));
          const before = previous[p.id];
          maxAcceleration = Math.max(maxAcceleration, Math.hypot(p.vx - before.vx, p.vy - before.vy) / DT);
          const moved = Math.hypot(p.x - before.x, p.y - before.y);
          maxStepSpeed = Math.max(maxStepSpeed, moved / DT);
          distanceError = Math.max(distanceError, Math.abs(p.distance - before.distance - moved));
          insidePitch &&= p.x >= 0 && p.x <= 105 && p.y >= 0 && p.y <= 68;
          if (p.role === 'GK') {
            keepersInside &&= p.x >= (p.team === 0 ? 0 : 88.5)
              && p.x <= (p.team === 0 ? 16.5 : 105) && p.y >= 13.84 && p.y <= 54.16;
          }
          for (let j = p.id + 1; j < 22; j++) {
            const q = state.players[j];
            minSeparation = Math.min(minSeparation, Math.hypot(p.x - q.x, p.y - q.y));
          }
        }
        const percentages = possessionPercent(state);
        possessionCorrect &&= percentages[0] + percentages[1] === 100;
      }
      expect(maxSpeed).toBeLessThanOrEqual(MAX_SPEED + 1e-8);
      expect(maxStepSpeed).toBeLessThanOrEqual(MAX_SPEED + 1e-8);
      expect(maxAcceleration).toBeLessThanOrEqual(MAX_ACCELERATION + 1e-8);
      expect(distanceError).toBeLessThan(1e-10);
      expect(minSeparation).toBeGreaterThanOrEqual(1);
      expect(insidePitch).toBe(true);
      expect(keepersInside).toBe(true);
      expect(possessionCorrect).toBe(true);
      expect(state.players.reduce((sum, p) => sum + p.distance, 0)).toBeGreaterThan(100);
    }
  }, 60000);
});

describe('simplified Law 11, both attack directions', () => {
  for (const team of [0, 1] as const) {
    const x = (n: number) => team === 0 ? n : 105 - n;
    const opponents = [95, 75, 65, 60].map(n => ({ team: (1 - team) as Team, x: x(n) }));
    it(`team ${team}: own half and halfway line are onside`, () => {
      expect(isOffsidePosition({ team, x: x(49) }, { x: x(30), y: 34 }, opponents)).toBe(false);
      expect(isOffsidePosition({ team, x: 52.5 }, { x: x(30), y: 34 }, opponents)).toBe(false);
    });
    it(`team ${team}: level with the second-to-last opponent is onside`, () => {
      expect(isOffsidePosition({ team, x: x(75) }, { x: x(60), y: 34 }, opponents)).toBe(false);
    });
    it(`team ${team}: behind or level with the ball is onside`, () => {
      expect(isOffsidePosition({ team, x: x(80) }, { x: x(85), y: 34 }, opponents)).toBe(false);
      expect(isOffsidePosition({ team, x: x(85) }, { x: x(85), y: 34 }, opponents)).toBe(false);
    });
    it(`team ${team}: ahead of both is an offside position`, () => {
      expect(isOffsidePosition({ team, x: x(80) }, { x: x(70), y: 34 }, opponents)).toBe(true);
    });
    it(`team ${team}: live line follows the nearer ball or defender, never own half`, () => {
      expect(offsideLine(opponents, { x: x(70), y: 34 }, team)).toBe(x(75));
      expect(offsideLine(opponents, { x: x(90), y: 34 }, team)).toBe(x(90));
      const ownHalfOpponents = [40, 35, 30].map(n => ({ team: (1 - team) as Team, x: x(n) }));
      expect(offsideLine(ownHalfOpponents, { x: x(25), y: 34 }, team)).toBe(52.5);
    });
  }
  const phase: OffsidePhase = { team: 0, passer: 5, intended: 7, positions: [9, 10], tick: 100 };
  it('does not penalize uninvolved offside-position attackers', () => {
    expect(offsideOffence(phase, 7, null)).toBe(false);
    expect(offsideOffence(phase, null, 8)).toBe(false);
  });
  it('calls an offence for the intended receiver or actual next-touch player only', () => {
    expect(offsideOffence(phase, 9, null)).toBe(true);
    expect(offsideOffence(phase, null, 10)).toBe(true);
    expect(offsideOffence(null, 9, 10)).toBe(false);
  });
  it('marks every offside-position attacker at the instant a teammate plays', () => {
    const state = createMatch('pass-snapshot');
    state.nextPass = 1;
    state.players[9].x = 100;
    state.players[9].from.x = 100; state.players[9].to.x = 100;
    state.players[10].x = 99;
    state.players[10].from.x = 99; state.players[10].to.x = 99;
    step(state);
    expect(state.offside?.tick).toBe(1);
    expect(state.offside?.positions).toContain(9);
    expect(state.offside?.positions).toContain(10);
  });
});

describe('normalized Gaussian heatmap', () => {
  const filter: HeatFilter = { team: 0, player: null, possessionOnly: false };
  it('integrates to one across team, player, possession and boundary kernels', () => {
    const samples = [
      { tick: 0, possession: 0 as Team, positions: Array.from({ length: 44 }, () => 0) },
      { tick: 6, possession: 1 as Team, positions: Array.from({ length: 44 }, (_, i) => i % 2 ? 68 : 105) },
      { tick: 12, possession: 0 as Team, positions: Array.from({ length: 44 }, (_, i) => i % 2 ? 34 : 52) },
    ];
    for (const player of [null, 5]) for (const possessionOnly of [false, true]) for (const sigma of [1, 4, 10]) {
      const density = gaussian(occupancy(samples, 18, { ...filter, player, possessionOnly }), sigma);
      expect(density.reduce((sum, n) => sum + n * CELL_X * CELL_Y, 0)).toBeCloseTo(1, 10);
    }
  });
  it('is identical at 30, 60, 120 fps and 1×/4× playback', () => {
    const run = (fps: number, speed: number) => {
      const replay = new Replay('heat-speed', '4-3-3');
      const clock = new FixedClock();
      for (let i = 0; i < fps * 8 / speed; i++) clock.frame(1 / fps, speed, () => replay.advance());
      // Floating point scheduling can leave one pending tick; compare a shared exact time.
      while (replay.head.tick < 480) replay.advance();
      expect(replay.head.tick).toBe(480);
      return gaussian(occupancy(replay.samples, 480, filter), 4);
    };
    const baseline = run(60, 1);
    for (const fps of [30, 60, 120]) for (const speed of [1, 4]) expect(run(fps, speed)).toEqual(baseline);
  });
  it('does not include future replay samples and returns zero before any elapsed time', () => {
    const replay = new Replay('partial', '4-3-3');
    for (let i = 0; i < 300; i++) replay.advance();
    const before = occupancy(replay.samples, 120, filter);
    for (let i = 0; i < 300; i++) replay.advance();
    expect(occupancy(replay.samples, 120, filter)).toEqual(before);
    expect([...occupancy(replay.samples, 0, filter)].every(n => n === 0)).toBe(true);
  });
});

describe('bounded fixed-step scheduling', () => {
  it('drops long-frame and hidden-tab time without catching up', () => {
    const clock = new FixedClock();
    let ticks = 0;
    clock.frame(30, 4, () => ticks++);
    expect(ticks).toBe(0);
    clock.frame(1 / 60, 4, () => ticks++);
    expect(ticks).toBe(4);
    clock.reset();
    expect(clock.accumulator).toBe(0);
  });
  it('never takes more than 24 steps per render at 4×', () => {
    const clock = new FixedClock();
    let ticks = 0;
    clock.frame(0.1, 4, () => ticks++);
    expect(ticks).toBeLessThanOrEqual(24);
    expect(clock.accumulator).toBeLessThan(DT + 1e-8);
  });
});
