// The stadium around the pitch, the mown grass and its markings, and the two goals. The
// crowd is generated once from a fixed seed so it is identical every run and every capture.

import { COLORS, GOAL, PITCH } from '../config.js';
import { TAU } from '../math.js';

function mulberry(seed) {
  let a = seed | 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildCrowd() {
  const rnd = mulberry(20261207);
  const reds = ['#e63946', '#ffffff', '#ff9aa2', '#a81f2c', '#ffd166'];
  const blues = ['#2f6df6', '#e8f0ff', '#9db9ff', '#1a44a8', '#ffffff'];
  const neutrals = ['#ffd166', '#c9d2e0', '#8b93a3', '#7bf1a8', '#c084fc'];
  const dots = [];
  const add = (x, y, side) => {
    const roll = rnd();
    const palette = roll < 0.12 ? neutrals : side === 0 ? reds : blues;
    dots.push({
      x,
      y,
      r: 1.5 + rnd() * 1.7,
      color: palette[Math.floor(rnd() * palette.length)],
      phase: rnd() * TAU,
      speed: 1.1 + rnd() * 1.6,
      jump: 0.5 + rnd() * 1.5,
    });
  };
  for (let row = 0; row < 3; row += 1) {
    for (let x = 10; x < 1270; x += 13) add(x + (rnd() - 0.5) * 7, 77 + row * 12 + (rnd() - 0.5) * 3, x < PITCH.cx ? 0 : 1);
  }
  for (let row = 0; row < 4; row += 1) {
    for (let x = 10; x < 1270; x += 13) add(x + (rnd() - 0.5) * 7, 656 + row * 14 + (rnd() - 0.5) * 3, x < PITCH.cx ? 0 : 1);
  }
  for (let col = 0; col < 5; col += 1) {
    for (let y = 120; y < 636; y += 15) {
      add(9 + col * 13 + (rnd() - 0.5) * 4, y + (rnd() - 0.5) * 5, 0);
      add(1211 + col * 13 + (rnd() - 0.5) * 4, y + (rnd() - 0.5) * 5, 1);
    }
  }
  return dots;
}

const CROWD = buildCrowd();
let skyGradient = null;
let floodGradient = null;

export function drawStadium(ctx, world, t) {
  if (!skyGradient) {
    skyGradient = ctx.createLinearGradient(0, 0, 0, PITCH.y + 40);
    skyGradient.addColorStop(0, COLORS.skyTop);
    skyGradient.addColorStop(0.55, COLORS.skyMid);
    skyGradient.addColorStop(1, COLORS.skyBottom);
    floodGradient = ctx.createRadialGradient(PITCH.cx, 30, 20, PITCH.cx, 30, 620);
    floodGradient.addColorStop(0, COLORS.floodlight);
    floodGradient.addColorStop(1, 'rgba(120,170,255,0)');
  }
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, 1280, 720);

  // Stands: dark raked blocks around all four sides of the pitch.
  ctx.fillStyle = COLORS.standBack;
  ctx.fillRect(0, 70, 1280, 44);
  ctx.fillRect(0, 640, 1280, 80);
  ctx.fillRect(0, 70, 74, 650);
  ctx.fillRect(1206, 70, 74, 650);
  ctx.fillStyle = COLORS.standFront;
  ctx.fillRect(0, 100, 1280, 14);
  ctx.fillRect(0, 640, 1280, 12);
  ctx.fillRect(60, 70, 14, 650);
  ctx.fillRect(1206, 70, 14, 650);

  // Crowd, bobbing gently; on a goal the whole stand jumps.
  const excitement = world ? world.effects.crowd : 0;
  for (let i = 0; i < CROWD.length; i += 1) {
    const d = CROWD[i];
    const bob = Math.sin(t * d.speed + d.phase) * (0.8 + excitement * 4.2);
    ctx.globalAlpha = 0.62 + excitement * 0.3;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y + bob, d.r, 0, TAU);
    ctx.fill();
    if (excitement > 0.45) {
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(d.x - d.r, d.y + bob - 1);
      ctx.lineTo(d.x - d.r * 1.7, d.y + bob - 5 - d.jump * 2);
      ctx.moveTo(d.x + d.r, d.y + bob - 1);
      ctx.lineTo(d.x + d.r * 1.7, d.y + bob - 5 - d.jump * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Floodlight haze over the top of the stands.
  ctx.fillStyle = floodGradient;
  ctx.fillRect(0, 0, 1280, 190);

  // Advertising boards along the two long sides.
  drawBoards(ctx, 104, 8);
  drawBoards(ctx, 644, 8);
}

function drawBoards(ctx, y, h) {
  const labels = ['THE COPPER CUP', 'RIVERSIDE PARK', 'MAKE.FUN', 'KICK OFF 20:00', 'COPPER CUP'];
  const width = 250;
  for (let i = 0; i < labels.length; i += 1) {
    const x = 8 + i * (width + 8);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(12,20,34,0.92)' : 'rgba(22,36,58,0.92)';
    ctx.fillRect(x, y, width, h);
    ctx.strokeStyle = 'rgba(120,165,225,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, h - 1);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(110,231,255,0.85)' : 'rgba(255,209,102,0.85)';
    ctx.font = '700 6px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[i], x + width / 2, y + h / 2 + 0.5);
  }
}

export function drawPitch(ctx) {
  // Mown stripes.
  const stripes = 14;
  const sw = PITCH.w / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
    ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw + 0.5, PITCH.h);
  }

  // Soft edge shading so the pitch sits in the stadium.
  const edge = ctx.createLinearGradient(0, PITCH.y, 0, PITCH.y + PITCH.h);
  edge.addColorStop(0, 'rgba(0,0,0,0.16)');
  edge.addColorStop(0.18, 'rgba(0,0,0,0)');
  edge.addColorStop(0.82, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = edge;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.strokeRect(PITCH.x + 1.5, PITCH.y + 1.5, PITCH.w - 3, PITCH.h - 3);

  ctx.beginPath();
  ctx.moveTo(PITCH.cx, PITCH.y);
  ctx.lineTo(PITCH.cx, PITCH.y + PITCH.h);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, 72, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, 4.5, 0, TAU);
  ctx.fill();

  const boxW = 150;
  const boxH = 300;
  const sixW = 58;
  const sixH = 170;
  ctx.strokeRect(PITCH.x, PITCH.cy - boxH / 2, boxW, boxH);
  ctx.strokeRect(PITCH.x + PITCH.w - boxW, PITCH.cy - boxH / 2, boxW, boxH);
  ctx.strokeRect(PITCH.x, PITCH.cy - sixH / 2, sixW, sixH);
  ctx.strokeRect(PITCH.x + PITCH.w - sixW, PITCH.cy - sixH / 2, sixW, sixH);

  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(PITCH.x + 104, PITCH.cy, 4, 0, TAU);
  ctx.arc(PITCH.x + PITCH.w - 104, PITCH.cy, 4, 0, TAU);
  ctx.fill();

  // Penalty arcs, the part outside the box.
  ctx.beginPath();
  ctx.arc(PITCH.x + 104, PITCH.cy, 70, -0.92, 0.92);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w - 104, PITCH.cy, 70, Math.PI - 0.92, Math.PI + 0.92);
  ctx.stroke();

  // Corner arcs.
  const corners = [
    [PITCH.x, PITCH.y, 0, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2, Math.PI],
    [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2, 0],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI, Math.PI * 1.5],
  ];
  for (const [x, y, a0, a1] of corners) {
    ctx.beginPath();
    ctx.arc(x, y, 15, a0, a1);
    ctx.stroke();
  }

  // The goal line is heavier inside the mouth.
  ctx.strokeStyle = 'rgba(255,255,255,0.98)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(PITCH.x, PITCH.cy - GOAL.mouth / 2);
  ctx.lineTo(PITCH.x, PITCH.cy + GOAL.mouth / 2);
  ctx.moveTo(PITCH.x + PITCH.w, PITCH.cy - GOAL.mouth / 2);
  ctx.lineTo(PITCH.x + PITCH.w, PITCH.cy + GOAL.mouth / 2);
  ctx.stroke();
}

export function drawGoals(ctx, world) {
  drawGoal(ctx, -1, world);
  drawGoal(ctx, 1, world);
}

function drawGoal(ctx, side, world) {
  const lineX = side < 0 ? PITCH.x : PITCH.x + PITCH.w;
  const backX = lineX + side * GOAL.depth;
  const top = PITCH.cy - GOAL.mouth / 2;
  const bottom = PITCH.cy + GOAL.mouth / 2;
  const ripple = world && world.effects.netSide === side ? world.effects.netRipple : 0;

  ctx.save();
  ctx.fillStyle = 'rgba(6,14,22,0.5)';
  ctx.fillRect(Math.min(lineX, backX), top, GOAL.depth, GOAL.mouth);

  // Net mesh, with a wave when the ball hits it.
  ctx.strokeStyle = COLORS.net;
  ctx.lineWidth = 1;
  for (let i = 1; i < GOAL.depth; i += 6) {
    const x = lineX + side * i;
    const wobble = ripple > 0 ? Math.sin(i * 0.8 + world.time * 22) * ripple * 5 : 0;
    ctx.beginPath();
    ctx.moveTo(x + wobble, top);
    ctx.lineTo(x + wobble, bottom);
    ctx.stroke();
  }
  for (let y = top; y <= bottom; y += 8) {
    const wobble = ripple > 0 ? Math.sin(y * 0.3 + world.time * 18) * ripple * 4 : 0;
    ctx.beginPath();
    ctx.moveTo(lineX, y + wobble);
    ctx.lineTo(backX, y + wobble);
    ctx.stroke();
  }

  // Frame: crossbar (the goal line), two side rails and the back bar.
  ctx.strokeStyle = COLORS.goalPost;
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(lineX, top);
  ctx.lineTo(lineX, bottom);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(lineX, top);
  ctx.lineTo(backX, top);
  ctx.moveTo(lineX, bottom);
  ctx.lineTo(backX, bottom);
  ctx.moveTo(backX, top);
  ctx.lineTo(backX, bottom);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  for (const y of [top, bottom]) {
    ctx.beginPath();
    ctx.arc(lineX, y, 3.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
