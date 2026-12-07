// The match: teams, clock, score, kickoffs, possession, goals and the four states the game
// moves through (title, play, goal, full time). It owns the rules and never draws anything.

import { BALL, GOAL, MATCH_SECONDS, PITCH, PLAYER } from './config.js';
import { createBall, resetBall, stepBall } from './ball.js';
import { createPlayer, movePlayer } from './player.js';
import { FORMATION, createTeam, defendingGoal, homeFor } from './team.js';
import { decideFor, nearestChaser } from './ai.js';
import { bestPass, passTo, shoot } from './actions.js';
import { clamp, distance } from './math.js';

export const STATE_TITLE = 'title';
export const STATE_PLAY = 'play';
export const STATE_GOAL = 'goal';
export const STATE_FULL = 'fulltime';

function emptyStats() {
  return { shots: [0, 0], saves: [0, 0], passes: [0, 0], possession: [0, 0] };
}

export function createWorld(random) {
  const ball = createBall();
  const teams = [createTeam(0, 1), createTeam(1, -1)];
  for (const team of teams) {
    team.players = FORMATION.map((spec) => {
      const home = homeFor(team.dir, spec.fx, spec.fy);
      const p = createPlayer(team.index, team.dir, spec, home);
      p.slot = spec;
      return p;
    });
  }
  const world = {
    ball,
    teams,
    players: [...teams[0].players, ...teams[1].players],
    random,
    time: 0,
    dt: 0,
    userTeam: 0,
    controlled: null,
    scorer: null,
    audio: null,
    stats: emptyStats(),
    match: {
      state: STATE_TITLE,
      clock: MATCH_SECONDS,
      score: [0, 0],
      goalTeam: -1,
      goalTimer: 0,
      banner: '',
      bannerTimer: 0,
      shotCharge: 0,
      switchLock: 0,
      kickoffGrace: 0,
    },
    effects: { confetti: [], particles: [], shake: 0, flash: 0, netRipple: 0, netSide: 1, crowd: 0.15, kick: 0 },
  };
  resetPositions(world);
  world.match.state = STATE_TITLE;
  return world;
}

export function resetPositions(world) {
  for (const team of world.teams) {
    for (const p of team.players) {
      const home = homeFor(team.dir, p.slot.fx, p.slot.fy);
      p.x = home.x;
      p.y = home.y;
      p.vx = 0;
      p.vy = 0;
      p.cooldown = 0;
      p.actionCooldown = 0;
      p.stamina = 100;
      p.facing = team.dir > 0 ? 0 : Math.PI;
    }
  }
  resetBall(world.ball);
}

export function kickoff(world, teamIndex) {
  resetPositions(world);
  const kicking = world.teams[teamIndex];
  const striker = kicking.players.find((p) => p.slot.role === 'ST');
  striker.x = PITCH.cx - kicking.dir * 20;
  striker.y = PITCH.cy;
  striker.facing = kicking.dir > 0 ? 0 : Math.PI;
  world.ball.x = PITCH.cx;
  world.ball.y = PITCH.cy;
  world.ball.owner = striker;
  world.ball.lastTouch = striker;
  striker.cooldown = 0;
  world.match.goalTeam = -1;
  world.match.banner = 'KICK OFF';
  world.match.bannerTimer = 1.1;
  world.match.kickoffGrace = 0.85;
  updateControlled(world);
}

export function startMatch(world) {
  world.match.state = STATE_PLAY;
  world.match.clock = MATCH_SECONDS;
  world.match.score = [0, 0];
  world.match.shotCharge = 0;
  world.stats = emptyStats();
  world.effects.confetti.length = 0;
  world.effects.particles.length = 0;
  world.scorer = null;
  kickoff(world, 0);
  world.audio?.whistle?.();
}

function updateControlled(world) {
  const owner = world.ball.owner;
  if (owner && owner.team === world.userTeam && !owner.isGK) {
    world.controlled = owner;
    return;
  }
  const nearest = nearestChaser(world, world.userTeam);
  if (!nearest) return;
  if (!world.controlled || world.controlled.team !== world.userTeam) {
    world.controlled = nearest;
    return;
  }
  const current = distance(world.controlled.x, world.controlled.y, world.ball.x, world.ball.y);
  const candidate = distance(nearest.x, nearest.y, world.ball.x, world.ball.y);
  if (candidate + 34 < current) world.controlled = nearest;
}

/** Cycle the human's control to the next outfield player nearest the ball. */
export function switchControlled(world) {
  const team = world.teams[world.userTeam];
  const sorted = team.players
    .filter((p) => !p.isGK)
    .sort((a, b) => distance(a.x, a.y, world.ball.x, world.ball.y) - distance(b.x, b.y, world.ball.x, world.ball.y));
  if (sorted.length === 0) return;
  const index = sorted.indexOf(world.controlled);
  world.controlled = sorted[(index + 1) % sorted.length];
  world.match.switchLock = 0.4;
}

function dribbleBall(world) {
  const b = world.ball;
  const o = b.owner;
  const ahead = PLAYER.radius + BALL.radius + 5;
  b.x = clamp(o.x + Math.cos(o.facing) * ahead, PITCH.x + BALL.radius, PITCH.x + PITCH.w - BALL.radius);
  b.y = clamp(o.y + Math.sin(o.facing) * ahead, PITCH.y + BALL.radius, PITCH.y + PITCH.h - BALL.radius);
  b.z = 0;
  b.vz = 0;
  b.vx = o.vx;
  b.vy = o.vy;
  b.spin += Math.hypot(o.vx, o.vy) * 0.004;
  b.trail.push({ x: b.x, y: b.y, z: 0 });
  if (b.trail.length > 12) b.trail.shift();
}

function steal(world, thief, owner) {
  world.ball.owner = thief;
  world.ball.lastTouch = thief;
  thief.cooldown = 0.18;
  owner.cooldown = 0.55;
  owner.stamina = Math.max(0, owner.stamina - 7);
  spawnParticles(world, world.ball.x, world.ball.y, 7, '#d8efc4');
  world.effects.kick = 1;
}

function resolvePossession(world, dt) {
  const b = world.ball;
  if (b.owner) {
    if (world.match.kickoffGrace > 0) return;
    const owner = b.owner;
    for (const p of world.players) {
      if (p.team === owner.team || p.isGK) continue;
      if (p.cooldown > 0 || owner.cooldown > 0) continue;
      if (distance(p.x, p.y, b.x, b.y) < BALL.tackleRadius && b.z < 12) {
        if (world.random() < 2.7 * dt) {
          steal(world, p, owner);
          break;
        }
      }
    }
    return;
  }
  if (b.z > 62) return;
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.cooldown > 0) continue;
    if (b.z > 17 && !p.isGK) continue;
    const radius = p.isGK ? 36 : BALL.controlRadius;
    const d = distance(p.x, p.y, b.x, b.y);
    if (d < radius && d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) {
    b.owner = best;
    b.lastTouch = best;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    b.z = 0;
    if (best.isGK) {
      world.stats.saves[best.team] += 1;
      world.audio?.save?.();
      spawnParticles(world, b.x, b.y, 6, '#bfe4ff');
    }
  }
}

function checkGoal(world) {
  const b = world.ball;
  if (b.owner) return;
  const inY = Math.abs(b.y - PITCH.cy) < GOAL.mouth / 2 - 2;
  if (!inY) return;
  if (b.x <= PITCH.x - 2 && b.z < GOAL.bar) scoreGoal(world, 1);
  else if (b.x >= PITCH.x + PITCH.w + 2 && b.z < GOAL.bar) scoreGoal(world, 0);
  else if ((b.x <= PITCH.x || b.x >= PITCH.x + PITCH.w) && b.z >= GOAL.bar) {
    b.vx *= -0.35;
    b.vy *= 0.55;
    b.vz = Math.abs(b.vz) * 0.35;
    world.effects.kick = 1;
    world.audio?.post?.();
  }
}

export function scoreGoal(world, teamIndex) {
  const m = world.match;
  m.score[teamIndex] += 1;
  m.state = STATE_GOAL;
  m.goalTeam = teamIndex;
  m.goalTimer = 3.6;
  m.banner = 'GOAL!';
  m.bannerTimer = 3.5;
  world.scorer = world.ball.lastTouch && world.ball.lastTouch.team === teamIndex ? world.ball.lastTouch : null;
  world.effects.shake = 20;
  world.effects.flash = 1;
  world.effects.netRipple = 1;
  world.effects.netSide = teamIndex === 0 ? 1 : -1;
  world.effects.crowd = 1;
  spawnConfetti(world, teamIndex === 0 ? PITCH.x + PITCH.w - 30 : PITCH.x + 30, PITCH.cy, 110);
  const b = world.ball;
  b.x = teamIndex === 0 ? PITCH.x + PITCH.w + 14 : PITCH.x - 14;
  world.audio?.goal?.();
}

function endMatch(world) {
  const m = world.match;
  m.state = STATE_FULL;
  m.banner = 'FULL TIME';
  m.bannerTimer = 5;
  world.effects.crowd = 0.7;
  world.audio?.whistle?.();
}

function applyUser(world, p, dt, intent) {
  const m = world.match;
  if (intent.aimActive) p.facing = Math.atan2(intent.aimY - p.y, intent.aimX - p.x);
  const hasBall = world.ball.owner === p;
  if (hasBall) {
    if (intent.shootDown) m.shotCharge = Math.min(1, m.shotCharge + dt / 0.7);
    if (intent.shootReleased) {
      shoot(world, p, intent.aimX, intent.aimY, Math.max(0.35, m.shotCharge));
      m.shotCharge = 0;
    } else if (intent.passPressed) {
      const mate = bestPass(world, p, intent.aimX, intent.aimY);
      if (mate) passTo(world, p, mate);
      else shoot(world, p, intent.aimX, intent.aimY, 0.42);
      m.shotCharge = 0;
    }
  } else {
    m.shotCharge = 0;
  }
  movePlayer(p, dt, intent.mx, intent.my, intent.sprint, PITCH);
}

function updateEffects(world, dt) {
  const e = world.effects;
  e.shake = Math.max(0, e.shake - dt * 44);
  e.flash = Math.max(0, e.flash - dt * 1.9);
  e.netRipple = Math.max(0, e.netRipple - dt * 0.55);
  e.crowd = Math.max(0.12, e.crowd - dt * 0.24);
  e.kick = Math.max(0, e.kick - dt * 5);

  for (const c of e.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 250 * dt;
    c.rot += c.vr * dt;
    c.life -= dt;
  }
  if (e.confetti.length > 0) e.confetti = e.confetti.filter((c) => c.life > 0);

  for (const p of e.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= dt;
  }
  if (e.particles.length > 0) e.particles = e.particles.filter((p) => p.life > 0);
}

export function spawnParticles(world, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    const a = world.random() * Math.PI * 2;
    const s = 40 + world.random() * 120;
    world.effects.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.35 + world.random() * 0.35,
      max: 0.7,
      size: 1.5 + world.random() * 2.5,
      color,
    });
  }
}

export function spawnConfetti(world, x, y, count) {
  const colors = ['#ffd166', '#ff6b6b', '#6ee7ff', '#7bf1a8', '#ffffff', '#c084fc'];
  for (let i = 0; i < count; i += 1) {
    const a = -Math.PI / 2 + (world.random() - 0.5) * 2.4;
    const s = 120 + world.random() * 380;
    world.effects.confetti.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      rot: world.random() * Math.PI,
      vr: (world.random() - 0.5) * 12,
      life: 1.6 + world.random() * 1.4,
      size: 3 + world.random() * 5,
      color: colors[Math.floor(world.random() * colors.length)],
    });
  }
}

/** Advance the match one fixed step. `intent` is the human's input, if they are playing. */
export function stepWorld(world, dt, intent) {
  world.time += dt;
  world.dt = dt;
  updateEffects(world, dt);
  const m = world.match;

  if (m.bannerTimer > 0) m.bannerTimer -= dt;

  if (m.state === STATE_GOAL) {
    m.goalTimer -= dt;
    for (const p of world.players) {
      if (p.team === m.goalTeam && !p.isGK && world.scorer) {
        const dx = world.scorer.x - p.x;
        const dy = world.scorer.y - p.y;
        movePlayer(p, dt, dx + Math.sin(world.time * 3 + p.number) * 46, dy + Math.cos(world.time * 2 + p.number) * 46, true, PITCH);
        p.celebrate = 1;
      } else {
        movePlayer(p, dt, 0, 0, false, PITCH);
        p.celebrate = Math.max(0, p.celebrate - dt);
      }
    }
    if (m.goalTimer <= 0) {
      m.state = STATE_PLAY;
      for (const p of world.players) p.celebrate = 0;
      kickoff(world, 1 - m.goalTeam);
    }
    world.audio?.crowd?.(world.effects.crowd);
    return;
  }

  if (m.state === STATE_FULL) {
    for (const p of world.players) movePlayer(p, dt, 0, 0, false, PITCH);
    world.audio?.crowd?.(world.effects.crowd);
    return;
  }

  if (m.state === STATE_TITLE) {
    for (const team of world.teams) {
      for (const p of team.players) {
        const home = homeFor(team.dir, p.slot.fx, p.slot.fy);
        const drift = Math.sin(world.time * 0.8 + p.number * 1.7) * 10;
        movePlayer(p, dt, home.x + drift - p.x, home.y + drift * 0.6 - p.y, false, PITCH);
      }
    }
    world.audio?.crowd?.(0.14);
    return;
  }

  if (m.state !== STATE_PLAY) return;

  m.clock -= dt;
  if (m.clock <= 0) {
    m.clock = 0;
    endMatch(world);
    return;
  }

  if (world.ball.owner) world.stats.possession[world.ball.owner.team] += dt;
  if (m.switchLock > 0) m.switchLock -= dt;
  if (m.kickoffGrace > 0) m.kickoffGrace -= dt;
  for (const p of world.players) if (p.actionCooldown > 0) p.actionCooldown -= dt;

  updateControlled(world);

  const safeIntent = intent || { mx: 0, my: 0, sprint: false, aimX: PITCH.cx, aimY: PITCH.cy, aimActive: false, shootDown: false, shootReleased: false, passPressed: false };
  for (const p of world.players) {
    if (p === world.controlled) {
      applyUser(world, p, dt, safeIntent);
      continue;
    }
    const decision = decideFor(world, p);
    if (decision.action === 'pass' && decision.mate && p.actionCooldown <= 0) passTo(world, p, decision.mate);
    else if (decision.action === 'shoot' && p.actionCooldown <= 0) shoot(world, p, decision.aimX, decision.aimY, decision.power);
    movePlayer(p, dt, decision.mx || 0, decision.my || 0, Boolean(decision.sprint), PITCH);
  }

  if (world.ball.owner) dribbleBall(world);
  else stepBall(world.ball, dt);

  resolvePossession(world, dt);
  checkGoal(world);

  const ball = world.ball;
  const near = 1 - clamp(distance(ball.x, ball.y, PITCH.cx, PITCH.cy) / (PITCH.w * 0.5), 0, 1);
  world.effects.crowd = Math.max(world.effects.crowd, 0.16 + near * 0.22);
  world.audio?.crowd?.(world.effects.crowd);
}

/** Advance only the visual effects, used by the screenshot scenes to settle a burst. */
export function tickEffects(world, dt) {
  updateEffects(world, dt);
}
