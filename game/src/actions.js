// The three things a player can do with the ball: pass, shoot, and shoot at goal. Kept
// apart from the AI so both the human-controlled player and the computer use one rulebook.

import { BALL, GOAL, PLAYER } from './config.js';
import { kickBall } from './ball.js';
import { clamp, distance, normalize } from './math.js';
import { attackingGoal } from './team.js';

export function nearestOpponent(world, p) {
  let best = null;
  let bestD = Infinity;
  for (const q of world.players) {
    if (q.team === p.team) continue;
    const d = distance(p.x, p.y, q.x, q.y);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  return best ? { p: best, d: bestD } : null;
}

export function nearestOpponentDistance(world, x, y, team) {
  let bestD = Infinity;
  for (const q of world.players) {
    if (q.team === team) continue;
    const d = distance(x, y, q.x, q.y);
    if (d < bestD) bestD = d;
  }
  return bestD;
}

/** The teammate that best continues the move toward (aimX, aimY), or null. */
export function bestPass(world, p, aimX, aimY) {
  const team = world.teams[p.team];
  const aim = normalize(aimX - p.x, aimY - p.y);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of team.players) {
    if (mate === p || mate.isGK) continue;
    const dx = mate.x - p.x;
    const dy = mate.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 52 || d > 620) continue;
    const align = (dx / d) * aim.x + (dy / d) * aim.y;
    const forward = dx * team.dir;
    const space = nearestOpponentDistance(world, mate.x, mate.y, p.team);
    let score = align * 80 + forward * 0.6 + Math.min(space, 150) * 0.6 - d * 0.16;
    if (space < 32) score -= 70;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

/** Roll the ball to a teammate, leading their run so the pass meets them. */
export function passTo(world, p, mate) {
  const ball = world.ball;
  const d = distance(p.x, p.y, mate.x, mate.y);
  const speed = clamp(d * 2.25, BALL.passSpeedMin, BALL.passSpeedMax);
  const travel = d / speed;
  const leadX = mate.x + mate.vx * travel * 0.9;
  const leadY = mate.y + mate.vy * travel * 0.9;
  const dir = normalize(leadX - p.x, leadY - p.y);
  kickBall(ball, dir.x * speed, dir.y * speed, Math.min(44, d * 0.09));
  ball.lastTouch = p;
  p.cooldown = PLAYER.controlCooldown;
  p.actionCooldown = 0.38;
  world.stats.passes[p.team] += 1;
  world.effects.kick = 1;
  world.audio?.pass?.();
}

/** Strike the ball toward a point with a power in 0..1; a hard shot rises off the grass. */
export function shoot(world, p, aimX, aimY, power) {
  const ball = world.ball;
  const dir = normalize(aimX - p.x, aimY - p.y);
  const speed = PLAYER.shotSpeedMin + power * (PLAYER.shotSpeedMax - PLAYER.shotSpeedMin);
  const lift = 55 + power * 205;
  kickBall(ball, dir.x * speed, dir.y * speed, lift);
  ball.lastTouch = p;
  p.cooldown = PLAYER.controlCooldown;
  p.actionCooldown = 0.5;
  world.stats.shots[p.team] += 1;
  world.effects.kick = 1;
  world.audio?.kick?.(power);
}

/** Aim at a corner of the goal the player attacks, with `accuracy` 0..1. */
export function shootAtGoal(world, p, accuracy = 0.72) {
  const goal = attackingGoal(world.teams[p.team]);
  const spread = (1 - accuracy) * GOAL.mouth * 0.5;
  const ty = goal.y + (world.random() * 2 - 1) * spread;
  const d = distance(p.x, p.y, goal.x, goal.y);
  shoot(world, p, goal.x, ty, clamp(d / 430, 0.45, 1));
}
