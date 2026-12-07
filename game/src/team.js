// Team identity and the 2-2-1 shape both sides start from. A formation slot is stored in
// the team's own attacking frame (fx 0 at its own goal, 1 at the opponent's), so the two
// teams are mirrored from one definition.

import { PITCH, TEAMS } from './config.js';

export const FORMATION = [
  { role: 'GK', fx: 0.045, fy: 0.5, number: 1 },
  { role: 'LB', fx: 0.24, fy: 0.26, number: 2 },
  { role: 'RB', fx: 0.24, fy: 0.74, number: 3 },
  { role: 'LM', fx: 0.46, fy: 0.34, number: 8 },
  { role: 'RM', fx: 0.46, fy: 0.66, number: 7 },
  { role: 'ST', fx: 0.64, fy: 0.5, number: 9 },
];

/** A formation slot in pitch coordinates for a team attacking in `dir` (+1 right, -1 left). */
export function homeFor(dir, fx, fy) {
  return {
    x: dir > 0 ? PITCH.x + fx * PITCH.w : PITCH.x + (1 - fx) * PITCH.w,
    y: PITCH.y + fy * PITCH.h,
  };
}

export function createTeam(index, dir) {
  return { index, dir, def: TEAMS[index], score: 0, players: [] };
}

/** The centre of the goal this team attacks. */
export function attackingGoal(team) {
  return {
    x: team.dir > 0 ? PITCH.x + PITCH.w : PITCH.x,
    y: PITCH.cy,
  };
}

/** The centre of the goal this team defends. */
export function defendingGoal(team) {
  return {
    x: team.dir > 0 ? PITCH.x : PITCH.x + PITCH.w,
    y: PITCH.cy,
  };
}
