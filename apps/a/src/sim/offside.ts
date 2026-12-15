import { HALF_L, PITCH_L } from './constants';

/**
 * Simplified Law 11. Players are points; all functions are pure and orientation aware.
 *
 * Team 0 attacks towards x = 105, team 1 towards x = 0. "Progress" q is the distance from the
 * team's OWN goal line along its attacking direction, so the opponents' goal line is always q = 105
 * and the halfway line q = 52.5, regardless of team.
 */

export interface Point {
  x: number;
  y: number;
}

/** Progress of world x for a team attacking in the +x (team 0) or -x (team 1) direction. */
export const progress = (team: 0 | 1, x: number): number => (team === 0 ? x : PITCH_L - x);
export const worldX = (team: 0 | 1, q: number): number => (team === 0 ? q : PITCH_L - q);

/**
 * The second-to-last opponent: the opponent (GK included) with the second-largest progress in the
 * attacking team's frame, i.e. second closest to the goal line being attacked.
 */
export function secondLastOpponentQ(attackingTeam: 0 | 1, opponentXs: ArrayLike<number>): number {
  let best = -Infinity;
  let second = -Infinity;
  for (let i = 0; i < opponentXs.length; i++) {
    const q = progress(attackingTeam, opponentXs[i]);
    if (q > best) {
      second = best;
      best = q;
    } else if (q > second) {
      second = q;
    }
  }
  return second;
}

/**
 * Live offside line (in the attacking team's progress frame): whichever of the ball and the
 * second-to-last opponent is closer to the opponents' goal line, never in the team's own half.
 */
export function offsideLineQ(ballQ: number, secondLastQ: number): number {
  return Math.max(ballQ, secondLastQ, HALF_L);
}

/**
 * Is an attacker in an offside position at the moment a teammate plays the ball?
 * All three must hold (strictly): (a) in the opponents' half, (b) nearer the goal line than the
 * ball, (c) nearer the goal line than the second-to-last opponent. Level => onside.
 */
export function isOffsidePosition(attackerQ: number, ballQ: number, secondLastQ: number): boolean {
  return attackerQ > HALF_L && attackerQ > ballQ && attackerQ > secondLastQ;
}

/**
 * Being in an offside position is not an offence. An offence is only called if the pass is
 * intended for that attacker, or that attacker is the next to touch the ball.
 * Returns the offending attacker, or null.
 */
export function judgeOffence(
  offsidePositions: ReadonlySet<number> | readonly number[],
  intendedReceiver: number | null,
  nextToucher: number | null,
): number | null {
  const has = (p: number) => (Array.isArray(offsidePositions) ? (offsidePositions as number[]).includes(p) : (offsidePositions as ReadonlySet<number>).has(p));
  if (intendedReceiver !== null && has(intendedReceiver)) return intendedReceiver;
  if (nextToucher !== null && has(nextToucher)) return nextToucher;
  return null;
}
