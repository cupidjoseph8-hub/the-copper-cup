// One player: position, velocity, facing, stamina and a short control cooldown. The
// simulation only ever calls movePlayer; the renderer reads the same fields.

import { PLAYER } from './config.js';
import { clamp, turnToward } from './math.js';

export function createPlayer(teamIndex, dir, spec, home) {
  return {
    team: teamIndex,
    role: spec.role,
    number: spec.number,
    isGK: spec.role === 'GK',
    x: home.x,
    y: home.y,
    vx: 0,
    vy: 0,
    facing: dir > 0 ? 0 : Math.PI,
    stamina: 100,
    homeX: home.x,
    homeY: home.y,
    targetX: home.x,
    targetY: home.y,
    cooldown: 0,
    celebrate: 0,
    run: 0,
  };
}

/**
 * Steer a player toward (mx, my) with acceleration, a stamina-limited top speed and a
 * sprint that drains stamina. The player never leaves the pitch.
 */
export function movePlayer(p, dt, mx, my, sprint, bounds) {
  const mag = Math.hypot(mx, my);
  const wantSprint = sprint && p.stamina > PLAYER.sprintFloor && mag > 0;
  let top = wantSprint ? PLAYER.sprintSpeed : PLAYER.maxSpeed;
  top *= 0.74 + 0.26 * (p.stamina / 100);
  if (p.isGK) top *= 1.18;

  const tx = mag > 0.001 ? (mx / mag) * top : 0;
  const ty = mag > 0.001 ? (my / mag) * top : 0;
  const rate = mag > 0.001 ? PLAYER.accel : PLAYER.decel;
  const step = rate * dt;
  p.vx += clamp(tx - p.vx, -step, step);
  p.vy += clamp(ty - p.vy, -step, step);

  p.x += p.vx * dt;
  p.y += p.vy * dt;

  const r = PLAYER.radius;
  p.x = clamp(p.x, bounds.x + r, bounds.x + bounds.w - r);
  p.y = clamp(p.y, bounds.y + r, bounds.y + bounds.h - r);

  const speed = Math.hypot(p.vx, p.vy);
  if (wantSprint && speed > 30) p.stamina = Math.max(0, p.stamina - PLAYER.staminaDrain * dt);
  else p.stamina = Math.min(100, p.stamina + PLAYER.staminaRegen * dt);

  if (speed > 14) p.facing = turnToward(p.facing, Math.atan2(p.vy, p.vx), PLAYER.turnRate * dt);
  if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - dt);
  p.run = speed / PLAYER.sprintSpeed;
}
