// The canvas, the letterboxed 1280x720 view and the draw order: stadium, pitch, goals,
// players, ball, effects, then the interface. A goal shakes the world layers only.

import { COLORS, VIEW } from '../config.js';
import { drawGoals, drawPitch, drawStadium } from './pitch.js';
import { drawBall, drawPlayers } from './players.js';
import { drawBanner, drawFullTime, drawHud, drawPause, drawTitle } from './hud.js';
import { drawAim, drawConfetti, drawFlash, drawGoalMarkings, drawParticles } from './effects.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(window.innerWidth * ratio));
    const height = Math.max(1, Math.round(window.innerHeight * ratio));
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / rect.width);
    const py = (clientY - rect.top) * (canvas.height / rect.height);
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function draw(world, pointer) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLORS.black;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    const shake = world.effects.shake;
    ctx.save();
    if (shake > 0.2) {
      ctx.translate(Math.sin(world.time * 97) * shake * 0.5, Math.cos(world.time * 83) * shake * 0.5);
    }
    drawStadium(ctx, world, world.time);
    drawPitch(ctx);
    drawGoalMarkings(ctx);
    drawGoals(ctx, world);
    drawPlayers(ctx, world, world.time);
    drawBall(ctx, world, world.time);
    drawParticles(ctx, world);
    drawConfetti(ctx, world);
    ctx.restore();

    drawAim(ctx, world, pointer);
    drawFlash(ctx, world);
    drawHud(ctx, world);
    drawBanner(ctx, world);

    if (world.match.state === 'title') drawTitle(ctx, world);
    else if (world.match.state === 'fulltime') drawFullTime(ctx, world);
    else if (world.match.state === 'paused') drawPause(ctx);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, view, toLogical, ctx };
}
