// The ball: a rolling body on the ground plus a height (z) and vertical speed (vz), so a
// shot can rise and dip while its shadow stays on the grass. Owned balls are positioned by
// the dribbler in world.js; loose balls are integrated here.

import { BALL, PITCH } from './config.js';
import { clamp } from './math.js';

export function createBall() {
  return {
    x: PITCH.cx,
    y: PITCH.cy,
    vx: 0,
    vy: 0,
    z: 0,
    vz: 0,
    spin: 0,
    owner: null,
    lastTouch: null,
    trail: [],
  };
}

export function resetBall(ball) {
  ball.x = PITCH.cx;
  ball.y = PITCH.cy;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.spin = 0;
  ball.owner = null;
  ball.lastTouch = null;
  ball.trail.length = 0;
}

/** Release the ball with a velocity and an optional lift. */
export function kickBall(ball, vx, vy, vz = 0) {
  const speed = Math.hypot(vx, vy);
  if (speed > BALL.maxSpeed) {
    vx = (vx / speed) * BALL.maxSpeed;
    vy = (vy / speed) * BALL.maxSpeed;
  }
  ball.owner = null;
  ball.vx = vx;
  ball.vy = vy;
  ball.vz = vz;
}

export function stepBall(ball, dt) {
  if (ball.owner) return;

  const speed = Math.hypot(ball.vx, ball.vy);
  const drag = ball.z > 2 ? BALL.airDrag : BALL.friction;
  const damp = Math.exp(-drag * dt);
  ball.vx *= damp;
  ball.vy *= damp;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  ball.vz -= BALL.gravity * dt;
  ball.z += ball.vz * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    if (ball.vz < -30) {
      ball.vz = -ball.vz * BALL.bounce;
      ball.vx *= 0.86;
      ball.vy *= 0.86;
    } else {
      ball.vz = 0;
    }
  }

  ball.spin += (speed * dt) / Math.max(1, BALL.radius);

  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 12) ball.trail.shift();

  const r = BALL.radius;
  if (ball.y < PITCH.y + r) {
    ball.y = PITCH.y + r;
    ball.vy = Math.abs(ball.vy) * 0.62;
  } else if (ball.y > PITCH.y + PITCH.h - r) {
    ball.y = PITCH.y + PITCH.h - r;
    ball.vy = -Math.abs(ball.vy) * 0.62;
  }

  if (ball.x < PITCH.x + r && !inMouth(ball.y)) {
    ball.x = PITCH.x + r;
    ball.vx = Math.abs(ball.vx) * 0.62;
  } else if (ball.x > PITCH.x + PITCH.w - r && !inMouth(ball.y)) {
    ball.x = PITCH.x + PITCH.w - r;
    ball.vx = -Math.abs(ball.vx) * 0.62;
  }
  ball.x = clamp(ball.x, PITCH.x - 40, PITCH.x + PITCH.w + 40);
}

export function inMouth(y) {
  const half = 75;
  return Math.abs(y - PITCH.cy) < half;
}
