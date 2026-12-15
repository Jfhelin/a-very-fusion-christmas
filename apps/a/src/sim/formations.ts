import { PITCH_W } from './constants';

export type FormationName = '4-3-3' | '4-4-2' | '3-5-2';
export const FORMATION_NAMES: FormationName[] = ['4-3-3', '4-4-2', '3-5-2'];

export enum Role {
  GK = 0,
  DEF = 1,
  MID = 2,
  FWD = 3,
}

export interface Slot {
  role: Role;
  /** Distance from own goal line along the attacking direction (m). */
  q: number;
  /** Lateral position in the team's own frame (m, 0..68). */
  y: number;
}

const gk: Slot = { role: Role.GK, q: 4, y: PITCH_W / 2 };
const d = (q: number, y: number): Slot => ({ role: Role.DEF, q, y });
const m = (q: number, y: number): Slot => ({ role: Role.MID, q, y });
const f = (q: number, y: number): Slot => ({ role: Role.FWD, q, y });

export const FORMATIONS: Record<FormationName, Slot[]> = {
  '4-3-3': [gk, d(26, 10), d(24, 26), d(24, 42), d(26, 58), m(44, 18), m(41, 34), m(44, 50), f(68, 10), f(73, 34), f(68, 58)],
  '4-4-2': [gk, d(26, 10), d(24, 26), d(24, 42), d(26, 58), m(46, 8), m(44, 26), m(44, 42), m(46, 60), f(70, 26), f(70, 42)],
  '3-5-2': [gk, d(24, 17), d(22, 34), d(24, 51), m(47, 6), m(43, 21), m(40, 34), m(43, 47), m(47, 62), f(70, 26), f(70, 42)],
};

/** Kick-off positions: everybody in own half, home taker (last slot centre-forward) is placed by the simulation. */
export function kickoffQ(slot: Slot): number {
  return Math.min(slot.q * 0.7, 48);
}
