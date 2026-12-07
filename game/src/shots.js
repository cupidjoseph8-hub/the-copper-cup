// The four screenshot scenes behind ?shot=cover|strike|goal|fulltime. Each one places the
// real players and ball directly, so the frame is the game's own renderer drawing its own
// state: a kickoff, a rising shot, a goal in the net and a finished match.

import { MATCH_SECONDS, PITCH } from './config.js';
import { resetPositions, scoreGoal, spawnConfetti, STATE_FULL, STATE_PLAY } from './world.js';

function player(team, role) {
  return team.players.find((p) => p.role === role);
}

function put(p, x, y, facing) {
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  p.facing = facing;
  p.cooldown = 0;
  p.actionCooldown = 0;
  p.run = 0;
}

function clear(world) {
  resetPositions(world);
  world.match.state = STATE_PLAY;
  world.match.score = [0, 0];
  world.match.clock = MATCH_SECONDS;
  world.match.banner = '';
  world.match.bannerTimer = 0;
  world.match.shotCharge = 0;
  world.match.goalTeam = -1;
  world.scorer = null;
  world.effects.confetti.length = 0;
  world.effects.particles.length = 0;
  world.effects.shake = 0;
  world.effects.flash = 0;
  world.effects.netRipple = 0;
  world.effects.netSide = 1;
  world.effects.crowd = 0.28;
  world.time = 3.2;
  const b = world.ball;
  b.owner = null;
  b.vx = 0;
  b.vy = 0;
  b.z = 0;
  b.vz = 0;
  b.trail.length = 0;
}

function coverScene(world) {
  const A = world.teams[0];
  const B = world.teams[1];
  world.match.clock = 114;
  put(player(A, 'GK'), 102, 376, 0);
  put(player(A, 'LB'), 252, 238, 0.1);
  put(player(A, 'RB'), 252, 514, -0.1);
  put(player(A, 'LM'), 472, 298, 0.2);
  put(player(A, 'RM'), 472, 454, -0.2);
  put(player(A, 'ST'), 600, 376, 0);
  put(player(B, 'GK'), 1178, 376, Math.PI);
  put(player(B, 'LB'), 1010, 240, Math.PI);
  put(player(B, 'RB'), 1022, 512, Math.PI);
  put(player(B, 'LM'), 802, 300, Math.PI);
  put(player(B, 'RM'), 812, 456, Math.PI);
  put(player(B, 'ST'), 686, 388, Math.PI);
  player(A, 'ST').stamina = 88;
  player(A, 'LM').stamina = 74;
  player(B, 'LB').stamina = 69;
  const b = world.ball;
  b.owner = player(A, 'ST');
  b.lastTouch = player(A, 'ST');
  b.x = 624;
  b.y = 376;
  world.effects.crowd = 0.3;
  world.controlled = player(A, 'ST');
}

function strikeScene(world) {
  const A = world.teams[0];
  const B = world.teams[1];
  world.match.clock = 67;
  world.match.score = [1, 0];
  put(player(A, 'GK'), 110, 376, 0);
  put(player(A, 'LB'), 640, 288, 0.35);
  put(player(A, 'RB'), 662, 470, -0.35);
  put(player(A, 'LM'), 850, 250, 0.12);
  put(player(A, 'RM'), 884, 474, -0.12);
  put(player(A, 'ST'), 942, 360, 0);
  put(player(B, 'GK'), 1172, 366, Math.PI);
  put(player(B, 'LB'), 1078, 282, Math.PI);
  put(player(B, 'RB'), 1092, 468, Math.PI);
  put(player(B, 'LM'), 1000, 244, Math.PI);
  put(player(B, 'RM'), 1002, 500, Math.PI);
  put(player(B, 'ST'), 762, 386, Math.PI);
  player(A, 'ST').stamina = 61;
  player(A, 'ST').run = 0.9;
  player(B, 'GK').stamina = 78;

  const b = world.ball;
  b.owner = null;
  b.lastTouch = player(A, 'ST');
  b.x = 1034;
  b.y = 352;
  b.vx = 780;
  b.vy = -16;
  b.z = 50;
  b.vz = 170;
  b.spin = 2.6;
  b.trail = [];
  for (let i = 9; i >= 0; i -= 1) {
    b.trail.push({ x: 1034 - i * 21, y: 352 + i * 2.6, z: Math.max(0, 50 - i * 3.2) });
  }
  world.effects.crowd = 0.64;
  world.effects.kick = 1;
  world.controlled = player(A, 'ST');
}

function goalScene(world) {
  const A = world.teams[0];
  const B = world.teams[1];
  world.match.clock = 22;
  world.match.score = [1, 1];
  world.ball.lastTouch = player(A, 'ST');
  scoreGoal(world, 0);
  world.match.clock = 22;
  world.match.goalTimer = 3.6;
  world.match.bannerTimer = 3.2;

  put(player(A, 'ST'), 1058, 328, -0.5);
  put(player(A, 'LM'), 1096, 266, -0.8);
  put(player(A, 'RM'), 1102, 398, -0.4);
  put(player(A, 'LB'), 980, 232, -0.9);
  put(player(A, 'RB'), 986, 470, -0.2);
  put(player(A, 'GK'), 330, 376, 0);
  for (const role of ['ST', 'LM', 'RM', 'LB', 'RB']) player(A, role).celebrate = 1;

  put(player(B, 'GK'), 1168, 388, Math.PI);
  put(player(B, 'LB'), 892, 300, Math.PI);
  put(player(B, 'RB'), 906, 470, Math.PI);
  put(player(B, 'LM'), 804, 344, Math.PI);
  put(player(B, 'RM'), 820, 430, Math.PI);
  put(player(B, 'ST'), 690, 386, Math.PI);

  const b = world.ball;
  b.owner = null;
  b.x = 1224;
  b.y = 376;
  b.vx = 0;
  b.vy = 0;
  b.z = 0;
  b.vz = 0;
  world.effects.flash = 0.5;
  world.effects.netRipple = 1;
  world.effects.netSide = 1;
  world.effects.crowd = 1;
  world.effects.shake = 9;
  spawnConfetti(world, 1130, 300, 40);
  world.controlled = player(A, 'ST');
}

function fullTimeScene(world) {
  const A = world.teams[0];
  const B = world.teams[1];
  world.match.state = STATE_FULL;
  world.match.clock = 0;
  world.match.score = [3, 2];
  world.stats = { shots: [15, 11], saves: [4, 6], passes: [96, 81], possession: [63, 55] };
  put(player(A, 'GK'), 120, 376, 0);
  put(player(A, 'LB'), 420, 250, 0);
  put(player(A, 'RB'), 440, 500, 0);
  put(player(A, 'LM'), 760, 220, 0);
  put(player(A, 'RM'), 780, 520, 0);
  put(player(A, 'ST'), 1000, 330, 0);
  put(player(B, 'GK'), 1160, 376, Math.PI);
  put(player(B, 'LB'), 820, 260, Math.PI);
  put(player(B, 'RB'), 840, 490, Math.PI);
  put(player(B, 'LM'), 520, 300, Math.PI);
  put(player(B, 'RM'), 540, 450, Math.PI);
  put(player(B, 'ST'), 340, 390, Math.PI);
  const b = world.ball;
  b.owner = null;
  b.x = 640;
  b.y = 410;
  b.z = 0;
  world.effects.crowd = 0.6;
  world.controlled = null;
}

/** Put the world in the named screenshot scene. Any other name is the kickoff cover. */
export function stageShot(name, world) {
  clear(world);
  if (name === 'strike') strikeScene(world);
  else if (name === 'goal') goalScene(world);
  else if (name === 'fulltime') fullTimeScene(world);
  else coverScene(world);
}
