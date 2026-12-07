// Goal confetti, tackle dust, the shot aim line and the white flash on a goal. These are
// drawn in the world's shaken transform, so a goal makes the whole pitch jump.

import { COLORS, PITCH } from '../config.js';
import { clamp } from '../math.js';

export function drawParticles(ctx, world) {
  for (const p of world.effects.particles) {
    ctx.globalAlpha = clamp(p.life / p.max, 0, 1) * 0.8;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawConfetti(ctx, world) {
  for (const c of world.effects.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = clamp(c.life, 0, 1);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function drawFlash(ctx, world) {
  const f = world.effects.flash;
  if (f <= 0) return;
  ctx.fillStyle = `rgba(255,255,255,${f * 0.28})`;
  ctx.fillRect(0, 0, 1280, 720);
}

export function drawAim(ctx, world, pointer) {
  const m = world.match;
  const p = world.controlled;
  if (!p || m.state !== 'play' || world.ball.owner !== p) return;
  const dx = pointer.x - p.x;
  const dy = pointer.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const reach = Math.min(250, Math.max(70, len));

  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.lineDashOffset = -world.time * 30;
  ctx.strokeStyle = 'rgba(110,231,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + ux * 18, p.y + uy * 18);
  ctx.lineTo(p.x + ux * reach, p.y + uy * reach);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(110,231,255,0.9)';
  ctx.lineWidth = 1.6;
  const cx = p.x + ux * reach;
  const cy = p.y + uy * reach;
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.moveTo(cx - 14, cy);
  ctx.lineTo(cx - 4, cy);
  ctx.moveTo(cx + 4, cy);
  ctx.lineTo(cx + 14, cy);
  ctx.moveTo(cx, cy - 14);
  ctx.lineTo(cx, cy - 4);
  ctx.moveTo(cx, cy + 4);
  ctx.lineTo(cx, cy + 14);
  ctx.stroke();

  const charge = m.shotCharge;
  if (charge > 0.01) {
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 25, -Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 25, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGoalMarkings(ctx) {
  // A soft glow inside each goal mouth so the target reads at a glance.
  const glow = ctx.createLinearGradient(PITCH.x, 0, PITCH.x + 60, 0);
  glow.addColorStop(0, 'rgba(255,255,255,0.10)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(PITCH.x, PITCH.cy - 75, 60, 150);
  const glow2 = ctx.createLinearGradient(PITCH.x + PITCH.w, 0, PITCH.x + PITCH.w - 60, 0);
  glow2.addColorStop(0, 'rgba(255,255,255,0.10)');
  glow2.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(PITCH.x + PITCH.w - 60, PITCH.cy - 75, 60, 150);
}
