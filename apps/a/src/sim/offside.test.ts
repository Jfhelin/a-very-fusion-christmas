import { describe, expect, it } from 'vitest';
import { HALF_L, N_PLAYERS, PITCH_L, TEAM_SIZE } from './constants';
import { isOffsidePosition, judgeOffence, offsideLineQ, progress, secondLastOpponentQ, worldX } from './offside';
import { Simulation } from './simulation';

/**
 * Team 0 attacks towards x = 105. Positions below are the attacker's progress q (m from own goal
 * line), the ball's q, and the second-to-last opponent's q.
 */
describe('offside position (simplified Law 11, players as points)', () => {
  it('attacker in their own half is onside, even if ahead of the ball and every opponent', () => {
    // Opponents all pushed back to their own goal line area is impossible here: put them behind the attacker.
    const secondLast = 20; // second-to-last opponent deep
    const ball = 10;
    const attacker = 40; // beyond both ball and second-last, but still in own half (< 52.5)
    expect(isOffsidePosition(attacker, ball, secondLast)).toBe(false);
  });

  it('the halfway line itself counts as onside', () => {
    expect(isOffsidePosition(HALF_L, 10, 20)).toBe(false);
    expect(isOffsidePosition(HALF_L + 0.01, 10, 20)).toBe(true);
  });

  it('attacker level with the second-to-last opponent is onside', () => {
    const ball = 55;
    const secondLast = 80;
    expect(isOffsidePosition(80, ball, secondLast)).toBe(false); // level
    expect(isOffsidePosition(80.001, ball, secondLast)).toBe(true); // just beyond
  });

  it('attacker behind the ball is onside (and level with the ball too)', () => {
    const secondLast = 70;
    expect(isOffsidePosition(75, 90, secondLast)).toBe(false); // behind the ball, beyond second-last
    expect(isOffsidePosition(90, 90, secondLast)).toBe(false); // level with the ball
  });

  it('attacker ahead of both the ball and the second-to-last opponent, in the opponents\' half, is in an offside position', () => {
    expect(isOffsidePosition(85, 60, 75)).toBe(true);
  });

  it('the same rules hold for team 1, who attacks towards x = 0', () => {
    // Team 1 attacker at x = 15 (q = 90); ball at x = 45 (q = 60); second-to-last opponent (team 0) at x = 30 (q = 75).
    expect(progress(1, 15)).toBe(90);
    expect(isOffsidePosition(progress(1, 15), progress(1, 45), progress(1, 30))).toBe(true);
    expect(isOffsidePosition(progress(1, 30), progress(1, 45), progress(1, 30))).toBe(false); // level with second-last
    expect(isOffsidePosition(progress(1, 60), progress(1, 70), progress(1, 20))).toBe(false); // own half (x = 60)
  });
});

describe('second-to-last opponent and the live offside line', () => {
  it('second-to-last opponent counts the goalkeeper, in the attacker\'s frame', () => {
    // Team 0 attacks +x. Opponents (team 1): GK at 100, defenders at 90 and 70, others far back.
    const xs = [100, 90, 70, 60, 50, 40, 30, 20, 10, 5, 3];
    expect(progress(0, secondLastOpponentQ(0, xs))).toBe(90);
    expect(secondLastOpponentQ(0, xs)).toBe(90);
    // Team 1 attacks -x: opponents (team 0): GK at 4, defender at 12, others up the pitch.
    const ys = [4, 12, 30, 40, 50, 60, 70, 80, 90, 95, 99];
    expect(secondLastOpponentQ(1, ys)).toBe(PITCH_L - 12);
  });

  it('the line is whichever of ball / second-to-last opponent is closer to the goal line', () => {
    expect(offsideLineQ(80, 70)).toBe(80); // ball is further forward
    expect(offsideLineQ(60, 75)).toBe(75); // second-to-last is further forward
  });

  it('the line is never drawn in the attacking team\'s own half', () => {
    expect(offsideLineQ(10, 30)).toBe(HALF_L);
    expect(offsideLineQ(0, 0)).toBe(HALF_L);
    expect(worldX(0, offsideLineQ(10, 30))).toBe(HALF_L);
    expect(worldX(1, offsideLineQ(10, 30))).toBe(HALF_L);
  });
});

describe('offside offence vs offside position', () => {
  it('an attacker in an offside position who is not involved in play is NOT penalised', () => {
    const inOffsidePosition = [9]; // player 9 is in an offside position when the pass is played
    // The pass is intended for player 6, and player 6 is the next to touch it.
    expect(judgeOffence(inOffsidePosition, 6, 6)).toBeNull();
    // Nobody has touched it yet and the pass is intended for someone else.
    expect(judgeOffence(new Set(inOffsidePosition), 6, null)).toBeNull();
  });

  it('is an offence if the pass is intended for the attacker in an offside position', () => {
    expect(judgeOffence([9], 9, null)).toBe(9);
  });

  it('is an offence if that attacker is the next to touch the ball', () => {
    expect(judgeOffence([9, 10], 6, 10)).toBe(10);
  });
});

describe('offside inside the live simulation', () => {
  it('marks exactly the attackers in an offside position when the pass is played; offences only involve marked players; lines stay in the right half', () => {
    let positionEvents = 0;
    let offenceEvents = 0;
    let uninvolved = 0;
    for (const [seed, home, away] of [['o1', '4-3-3', '4-4-2'], ['o2', '3-5-2', '4-3-3'], ['o3', '4-4-2', '3-5-2'], ['o4', '4-3-3', '4-3-3']] as const) {
      const sim = new Simulation({ seed, home, away });
      const lastMarked: Array<Set<number>> = [new Set(), new Set()];
      for (let s = 0; s < 60 * 60 * 12; s++) {
        sim.stepOnce();
        // Live lines: never in the attacking team's own half.
        expect(sim.offsideLineX(0)).toBeGreaterThanOrEqual(HALF_L);
        expect(sim.offsideLineX(1)).toBeLessThanOrEqual(HALF_L);
        const events = sim.drainEvents();
        // An immediate offence relocates the ball for the restart, so positions can't be rechecked then.
        const sameStepOffence = events.some((e) => e.type === 'offence');
        for (const ev of events) {
          if (ev.type === 'offside-position') {
            positionEvents++;
            const t = ev.team;
            const sl = secondLastOf(sim, t);
            const expected: number[] = [];
            for (let k = 0; k < TEAM_SIZE; k++) {
              const i = t * TEAM_SIZE + k;
              if (isOffsidePosition(progress(t, sim.px[i]), progress(t, sim.ballX), sl)) expected.push(i);
            }
            // Every attacker in an offside position (other than the passer) is marked; nobody else is.
            if (!sameStepOffence) expect(ev.players!.slice().sort((a, b) => a - b)).toEqual(expected);
            lastMarked[t] = new Set(ev.players);
          }
          if (ev.type === 'offence') {
            offenceEvents++;
            // An offence is only ever given against a player who was marked at the pass.
            expect(lastMarked[ev.team].has(ev.player)).toBe(true);
          }
        }
      }
      // Marked players who never became involved were not penalised: positions >> offences.
      const st = sim.stats();
      uninvolved += st.offsidePositions[0] + st.offsidePositions[1] - st.offences[0] - st.offences[1];
    }
    expect(positionEvents).toBeGreaterThan(5);
    expect(offenceEvents).toBeGreaterThan(0);
    expect(uninvolved).toBeGreaterThan(0);
  });
});

function secondLastOf(sim: Simulation, team: 0 | 1): number {
  const off = team === 0 ? TEAM_SIZE : 0;
  const xs: number[] = [];
  for (let k = 0; k < TEAM_SIZE; k++) xs.push(sim.px[off + k]);
  return secondLastOpponentQ(team, xs);
}

// Keep N_PLAYERS referenced for readers: 22 players, 11 per side.
void N_PLAYERS;
