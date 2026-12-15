/** All simulation units are SI: metres, seconds, m/s, m/s². */
export const PITCH_L = 105;
export const PITCH_W = 68;
export const HALF_L = PITCH_L / 2;
export const GOAL_WIDTH = 7.32;
export const PENALTY_DEPTH = 16.5;
export const PENALTY_WIDTH = 40.32;

export const STEP_HZ = 60;
export const DT = 1 / STEP_HZ;
export const MATCH_SECONDS = 90 * 60;
export const MATCH_STEPS = MATCH_SECONDS * STEP_HZ;

export const MAX_SPEED = 9; // m/s, hard cap
export const MAX_ACCEL = 4; // m/s², hard cap
export const MIN_SEP = 1; // m, hard minimum separation between any two players

export const N_PLAYERS = 22;
export const TEAM_SIZE = 11;

/** Keyframe cadence for the replay history (1 s). */
export const KEYFRAME_INTERVAL = 60;
/** Heat samples are taken every 6 sim steps = 10 Hz, independent of rendering. */
export const HEAT_SAMPLE_INTERVAL = 6;
export const HEAT_SAMPLE_DT = HEAT_SAMPLE_INTERVAL * DT;
export const MAX_HEAT_SAMPLES = Math.floor(MATCH_STEPS / HEAT_SAMPLE_INTERVAL);

export const teamOf = (i: number): 0 | 1 => (i < TEAM_SIZE ? 0 : 1);
