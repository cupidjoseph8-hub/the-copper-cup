// Computer players. Each one returns a movement vector and, when it decides to act, the
// pass or shot to make. The world applies it, so the AI never touches the ball directly.

import { GOAL, PITCH } from './config.js';
import { clamp, distance, normalize } from './math.js';
import { attackingGoal, defendingGoal, homeFor } from './team.js';
import { bestPass, nearestOpponent } from './actions.js';

/** The outfield player nearest the ball: the one that closes it down. */
export function nearestChaser(world, teamIndex) {
  const ball = world.ball;
  let best = null;
  let bestD = Infinity;
  for (const p of world.teams[teamIndex].players) {
    if (p.isGK) continue;
    const d = distance(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function keeperDecision(world, p) {
  const team = world.teams[p.team];
  const goal = defendingGoal(team);
  const ball = world.ball;
  const baseX = goal.x - team.dir * 26;
  let tx = baseX;
  let ty = clamp(ball.y, PITCH.cy - GOAL.mouth * 0.34, PITCH.cy + GOAL.mouth * 0.34);

  if (ball.owner === p) {
    const mate = bestPass(world, p, PITCH.cx + team.dir * 120, PITCH.cy);
    if (mate) return { action: 'pass', mate, mx: 0, my: 0 };
    return { action: 'shoot', aimX: PITCH.cx + team.dir * 260, aimY: PITCH.cy + (world.random() * 2 - 1) * 120, power: 0.9 };
  }

  const towardGoal = team.dir > 0 ? ball.vx < -40 : ball.vx > 40;
  if (!ball.owner && towardGoal) {
    const t = (goal.x - ball.x) / (ball.vx || 1);
    if (t > 0 && t < 1.4) {
      ty = clamp(ball.y + ball.vy * t, PITCH.cy - GOAL.mouth * 0.46, PITCH.cy + GOAL.mouth * 0.46);
    }
  }

  const ballToGoal = distance(ball.x, ball.y, goal.x, goal.y);
  if (!ball.owner && ballToGoal < 168) {
    tx = ball.x;
    ty = ball.y;
  } else if (ball.x * team.dir > PITCH.cx * team.dir) {
    tx = goal.x - team.dir * 44;
  }
  return { mx: tx - p.x, my: ty - p.y, sprint: true };
}

function formationTarget(world, p) {
  const team = world.teams[p.team];
  const ball = world.ball;
  const slot = p.slot;
  const home = homeFor(team.dir, slot.fx, slot.fy);
  const hasBall = ball.owner !== null && ball.owner.team === p.team;

  let x = home.x + (ball.x - PITCH.cx) * (hasBall ? 0.3 : 0.2);
  let y = home.y + (ball.y - PITCH.cy) * 0.16;
  x += hasBall ? team.dir * 34 : -team.dir * 24;

  if (slot.role === 'ST') {
    if (hasBall) {
      x = clamp(ball.x + team.dir * 128, PITCH.x + 42, PITCH.x + PITCH.w - 42);
      y = clamp(ball.y + Math.sin(world.time * 1.6 + p.number) * 74, PITCH.y + 52, PITCH.y + PITCH.h - 52);
    } else {
      y = clamp(ball.y + (slot.fy - 0.5) * 120, PITCH.y + 52, PITCH.y + PITCH.h - 52);
    }
  }

  if (!hasBall && (slot.role === 'LB' || slot.role === 'RB' || slot.role === 'LM' || slot.role === 'RM')) {
    const opp = nearestOpponent(world, p);
    if (opp && opp.d < 190) {
      const own = defendingGoal(team);
      const toward = normalize(own.x - opp.p.x, own.y - opp.p.y);
      x = opp.p.x + toward.x * 24;
      y = opp.p.y + toward.y * 24;
    }
  }

  return {
    x: clamp(x, PITCH.x + 30, PITCH.x + PITCH.w - 30),
    y: clamp(y, PITCH.y + 30, PITCH.y + PITCH.h - 30),
  };
}

/** What a computer player wants to do this frame. */
export function decideFor(world, p) {
  const team = world.teams[p.team];
  const ball = world.ball;
  if (p.isGK) return keeperDecision(world, p);

  if (ball.owner === p) {
    const goal = attackingGoal(team);
    const opp = nearestOpponent(world, p);
    const dGoal = distance(p.x, p.y, goal.x, goal.y);
    const pressure = opp ? opp.d : 999;

    if (p.actionCooldown <= 0) {
      if (dGoal < 300 && (pressure > 40 || dGoal < 155)) {
        return {
          action: 'shoot',
          aimX: goal.x,
          aimY: goal.y + (world.random() * 2 - 1) * GOAL.mouth * 0.42,
          power: clamp(dGoal / 460, 0.45, 0.95),
        };
      }
      if (pressure < 54 || world.random() < 0.55 * world.dt) {
        const mate = bestPass(world, p, goal.x, goal.y);
        if (mate) return { action: 'pass', mate };
      }
    }

    let mx = goal.x - p.x;
    let my = goal.y - p.y;
    if (opp && pressure < 92) {
      mx += (p.x - opp.p.x) * 0.95;
      my += (p.y - opp.p.y) * 0.95;
    }
    return { mx, my, sprint: p.stamina > 45 && pressure > 42 };
  }

  if (nearestChaser(world, p.team) === p) {
    const lead = 0.17;
    return {
      mx: ball.x + ball.vx * lead - p.x,
      my: ball.y + ball.vy * lead - p.y,
      sprint: p.stamina > 22,
    };
  }

  const target = formationTarget(world, p);
  return { mx: target.x - p.x, my: target.y - p.y, sprint: false };
}
