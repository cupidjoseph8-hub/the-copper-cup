// Players and the ball. Top-down, with a soft shadow under each body, a readable kit and a
// number, a highlight ring on the player you control, and a ball that lifts off the grass.

import { BALL, COLORS, PLAYER, TEAMS } from '../config.js';
import { TAU } from '../math.js';

const SKIN = ['#f0c39a', '#d99b6c', '#a86a44', '#7a4a2e', '#f6d7b8'];

function drawPlayer(ctx, p, team, selected, t) {
  const def = team.def;
  const bob = Math.sin(t * 9 + p.number * 1.3) * Math.min(1.6, p.run * 3);
  const x = p.x;
  const y = p.y + bob;

  // Shadow.
  ctx.fillStyle = COLORS.shadow;
  ctx.beginPath();
  ctx.ellipse(x, p.y + 8, 12, 6, 0, 0, TAU);
  ctx.fill();

  if (selected) {
    const pulse = 0.55 + 0.25 * Math.sin(t * 6);
    ctx.strokeStyle = `rgba(110,231,255,${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = 'rgba(110,231,255,0.16)';
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, TAU);
    ctx.fill();
  }

  // Legs / boots behind the body, pointing where the player faces.
  const fx = Math.cos(p.facing);
  const fy = Math.sin(p.facing);
  ctx.strokeStyle = 'rgba(10,14,22,0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const step = Math.sin(t * 16 + p.number) * 3 * Math.min(1, p.run * 2);
  ctx.beginPath();
  ctx.moveTo(x - fy * 5 - fx * 2, y + fx * 5 - fy * 2);
  ctx.lineTo(x - fy * 6 + fx * 9 + step, y + fx * 6 + fy * 9 + step);
  ctx.moveTo(x + fy * 5 - fx * 2, y - fx * 5 - fy * 2);
  ctx.lineTo(x + fy * 6 + fx * 9 - step, y - fx * 6 + fy * 9 - step);
  ctx.stroke();

  // Body in the team kit.
  const body = p.isGK ? def.gk : def.kit;
  const dark = p.isGK ? def.gkDark : def.kitDark;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, PLAYER.radius, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Kit trim: a stripe across the shirt and a shoulder band.
  ctx.strokeStyle = p.isGK ? 'rgba(20,30,20,0.5)' : def.trim;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(p.facing + Math.PI / 2) * 8, y - Math.sin(p.facing + Math.PI / 2) * 8);
  ctx.lineTo(x + Math.cos(p.facing + Math.PI / 2) * 8, y + Math.sin(p.facing + Math.PI / 2) * 8);
  ctx.stroke();

  // Head.
  ctx.fillStyle = SKIN[p.number % SKIN.length];
  ctx.beginPath();
  ctx.arc(x + fx * 1.5, y + fy * 1.5, 4.6, 0, TAU);
  ctx.fill();

  // Number.
  ctx.fillStyle = p.isGK ? '#1b2a18' : '#ffffff';
  ctx.font = '700 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), x, y + 0.5);

  // Facing boot.
  ctx.fillStyle = 'rgba(8,12,18,0.85)';
  ctx.beginPath();
  ctx.arc(x + fx * (PLAYER.radius + 2), y + fy * (PLAYER.radius + 2), 2.6, 0, TAU);
  ctx.fill();

  if (p.celebrate > 0) {
    ctx.strokeStyle = SKIN[p.number % SKIN.length];
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 6);
    ctx.lineTo(x - 11, y - 14);
    ctx.moveTo(x + 7, y - 6);
    ctx.lineTo(x + 11, y - 14);
    ctx.stroke();
  }

  if (selected) {
    ctx.fillStyle = 'rgba(8,12,20,0.7)';
    ctx.fillRect(x - 14, y + 19, 28, 3.5);
    ctx.fillStyle = p.stamina > 40 ? COLORS.good : p.stamina > 16 ? COLORS.warn : COLORS.bad;
    ctx.fillRect(x - 13.5, y + 19.5, 27 * (p.stamina / 100), 2.5);
  }
}

export function drawPlayers(ctx, world, t) {
  const selected = world.controlled;
  const order = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of order) drawPlayer(ctx, p, world.teams[p.team], p === selected, t);
}

export function drawBall(ctx, world, t) {
  const b = world.ball;
  const r = BALL.radius;
  const lift = b.z * 0.55;
  const bx = b.x;
  const by = b.y - lift;

  // Shadow on the grass, smaller and fainter as the ball rises.
  const shrink = 1 - Math.min(0.5, b.z / 180);
  ctx.fillStyle = `rgba(4,10,16,${0.34 * shrink})`;
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 3, r * 1.05 * shrink, r * 0.6 * shrink, 0, 0, TAU);
  ctx.fill();

  // Speed trail.
  if (b.trail.length > 2 && Math.hypot(b.vx, b.vy) > 240) {
    for (let i = 0; i < b.trail.length; i += 1) {
      const node = b.trail[i];
      const a = (i / b.trail.length) * 0.28;
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.arc(node.x, node.y - node.z * 0.55, r * (0.35 + (i / b.trail.length) * 0.6), 0, TAU);
      ctx.fill();
    }
  }

  // Soft glow so the ball reads against the grass.
  const glow = ctx.createRadialGradient(bx, by, r * 0.4, bx, by, r * 2.6);
  glow.addColorStop(0, 'rgba(255,255,255,0.28)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(bx, by, r * 2.6, 0, TAU);
  ctx.fill();

  // Ball body.
  ctx.fillStyle = COLORS.ball;
  ctx.beginPath();
  ctx.arc(bx, by, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,22,30,0.9)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // A few dark panels that rotate with the ball.
  ctx.fillStyle = COLORS.ballDark;
  for (let i = 0; i < 3; i += 1) {
    const a = b.spin + (i * TAU) / 3;
    const px = bx + Math.cos(a) * r * 0.42;
    const py = by + Math.sin(a) * r * 0.42;
    ctx.beginPath();
    ctx.arc(px, py, r * 0.26, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(bx - r * 0.3, by - r * 0.35, r * 0.22, 0, TAU);
  ctx.fill();
}
