// The scoreboard, clock, stamina meter, banners and the title, pause and full-time cards.
// Everything here is interface, so it is drawn after the world and never shaken.

import { COLORS, CUP, FONT_DISPLAY, GOAL, MATCH_SECONDS, PITCH, TEAMS } from '../config.js';
import { clamp } from '../math.js';
import { formatClock, roundRect, text } from './draw.js';

function badge(ctx, x, y, r, team) {
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(r * 0.82)}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(team.initials, x, y + 0.5);
}

function possessionBar(ctx, world, y) {
  const total = world.stats.possession[0] + world.stats.possession[1];
  const a = total > 0.2 ? world.stats.possession[0] / total : 0.5;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, y, 1280, 4);
  ctx.fillStyle = TEAMS[0].kit;
  ctx.fillRect(0, y, 1280 * a, 4);
  ctx.fillStyle = TEAMS[1].kit;
  ctx.fillRect(1280 * a, y, 1280 * (1 - a), 4);
}

export function drawHud(ctx, world) {
  const m = world.match;
  const grad = ctx.createLinearGradient(0, 0, 0, 72);
  grad.addColorStop(0, 'rgba(9,14,24,0.97)');
  grad.addColorStop(1, 'rgba(7,11,20,0.9)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 72);
  ctx.strokeStyle = COLORS.hudEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 71.5);
  ctx.lineTo(1280, 71.5);
  ctx.stroke();

  const a = TEAMS[0];
  const b = TEAMS[1];
  badge(ctx, 40, 34, 17, a);
  text(ctx, a.name.toUpperCase(), 66, 27, 15, COLORS.text, 'left', 700);
  text(ctx, 'HOME', 66, 46, 9, COLORS.muted, 'left', 600);
  badge(ctx, 1240, 34, 17, b);
  text(ctx, b.name.toUpperCase(), 1214, 27, 15, COLORS.text, 'right', 700);
  text(ctx, 'AWAY', 1214, 46, 9, COLORS.muted, 'right', 600);

  text(ctx, CUP.name.toUpperCase(), 640, 12, 9, COLORS.muted, 'center', 700);
  text(ctx, `${m.score[0]}`, 606, 40, 34, COLORS.text, 'right', 800, true);
  ctx.fillStyle = COLORS.muted;
  ctx.beginPath();
  ctx.arc(640, 33, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(640, 47, 3.4, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${m.score[1]}`, 674, 40, 34, COLORS.text, 'left', 800, true);

  const clock = formatClock(m.clock);
  ctx.fillStyle = m.state === 'fulltime' ? 'rgba(255,107,107,0.18)' : 'rgba(110,231,255,0.12)';
  roundRect(ctx, 600, 52, 80, 16, 8);
  ctx.fill();
  text(ctx, m.state === 'fulltime' ? 'FT' : clock, 640, 60, 12, m.state === 'fulltime' ? COLORS.bad : COLORS.accent, 'center', 700);

  possessionBar(ctx, world, 69);

  // Stamina and shot power for the player you control.
  const p = world.controlled;
  if (p) {
    ctx.fillStyle = 'rgba(7,12,21,0.82)';
    roundRect(ctx, 20, 660, 208, 50, 10);
    ctx.fill();
    ctx.strokeStyle = COLORS.hudEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, `STAMINA · #${p.number} ${p.role}`, 32, 674, 9, COLORS.muted, 'left', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    roundRect(ctx, 32, 683, 184, 8, 4);
    ctx.fill();
    ctx.fillStyle = p.stamina > 40 ? COLORS.good : p.stamina > 16 ? COLORS.warn : COLORS.bad;
    roundRect(ctx, 32, 683, Math.max(4, 184 * (p.stamina / 100)), 8, 4);
    ctx.fill();
    const power = m.shotCharge;
    text(ctx, 'SHOT POWER', 32, 700, 8, COLORS.muted, 'left', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    roundRect(ctx, 92, 696, 124, 6, 3);
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    roundRect(ctx, 92, 696, Math.max(0, 124 * power), 6, 3);
    ctx.fill();
  }

  text(ctx, 'WASD / Arrows move   ·   Shift sprint   ·   Space pass   ·   Hold click to shoot   ·   Q switch   ·   P pause', 640, 704, 10, 'rgba(159,176,200,0.8)', 'center', 600);
}

export function drawBanner(ctx, world) {
  const m = world.match;
  if (m.bannerTimer <= 0 || !m.banner) return;
  const life = clamp(m.bannerTimer, 0, 1);
  const pop = 1 + (1 - clamp(m.bannerTimer / 0.35, 0, 1)) * 0.12;
  const goal = m.banner === 'GOAL!';
  const team = m.goalTeam >= 0 ? TEAMS[m.goalTeam] : TEAMS[0];
  ctx.save();
  ctx.globalAlpha = clamp(life * 2.2, 0, 1);
  ctx.translate(640, goal ? 286 : 250);
  ctx.scale(pop, pop);
  const w = goal ? 520 : 340;
  const h = goal ? 128 : 74;
  ctx.fillStyle = 'rgba(6,10,18,0.86)';
  roundRect(ctx, -w / 2, -h / 2, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = goal ? team.kit : 'rgba(120,165,225,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (goal) {
    text(ctx, 'GOAL!', 0, -18, 72, team.kit, 'center', 900, true);
    text(ctx, team.name.toUpperCase(), 0, 34, 18, COLORS.text, 'center', 700);
    if (world.scorer) text(ctx, `#${world.scorer.number} ${world.scorer.role}`, 0, 56, 11, COLORS.muted, 'center', 600);
  } else {
    text(ctx, m.banner, 0, 0, 38, COLORS.text, 'center', 800, true);
  }
  ctx.restore();
}

export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(4,8,15,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 270;
  const y = 146;
  const w = 740;
  const h = 432;
  ctx.fillStyle = 'rgba(9,14,25,0.95)';
  roundRect(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,165,225,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  text(ctx, 'AN ORIGINAL BROWSER FOOTBALL GAME', 640, y + 34, 10, COLORS.accent, 'center', 700);
  text(ctx, CUP.name.toUpperCase(), 640, y + 82, 54, COLORS.text, 'center', 900, true);
  text(ctx, CUP.venue.toUpperCase(), 640, y + 118, 12, COLORS.muted, 'center', 700);

  badge(ctx, 470, y + 170, 22, TEAMS[0]);
  text(ctx, TEAMS[0].name.toUpperCase(), 640 - 90, y + 170, 17, TEAMS[0].kit, 'center', 800);
  text(ctx, 'VS', 640, y + 170, 13, COLORS.muted, 'center', 700);
  text(ctx, TEAMS[1].name.toUpperCase(), 640 + 90, y + 170, 17, TEAMS[1].kit, 'center', 800);
  badge(ctx, 810, y + 170, 22, TEAMS[1]);

  text(ctx, '2-MINUTE MATCH  ·  6-A-SIDE  ·  PLAYED WITH KEYBOARD AND MOUSE', 640, y + 210, 10, COLORS.muted, 'center', 600);

  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS SPACE OR CLICK TO KICK OFF', 640, y + 258, 21, COLORS.gold, 'center', 800, true);
  ctx.globalAlpha = 1;

  const lines = [
    ['WASD / Arrows', 'move'],
    ['Shift', 'sprint (stamina)'],
    ['Space', 'pass'],
    ['Hold left click', 'charge a shot'],
    ['Q', 'switch player'],
    ['P / Esc', 'pause'],
  ];
  for (let i = 0; i < lines.length; i += 1) {
    const col = i < 3 ? 0 : 1;
    const row = i % 3;
    const lx = x + 96 + col * 320;
    const ly = y + 306 + row * 30;
    text(ctx, lines[i][0], lx, ly, 12, COLORS.text, 'left', 700);
    text(ctx, lines[i][1], lx + 128, ly, 12, COLORS.muted, 'left', 500);
  }
}

export function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(4,8,15,0.7)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 250;
  const y = 138;
  const w = 780;
  const h = 452;
  ctx.fillStyle = 'rgba(9,14,25,0.96)';
  roundRect(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,165,225,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const [sa, sb] = world.match.score;
  const winner = sa === sb ? null : sa > sb ? TEAMS[0] : TEAMS[1];
  text(ctx, 'FULL TIME', 640, y + 46, 16, COLORS.muted, 'center', 700);
  text(ctx, `${sa}  –  ${sb}`, 640, y + 118, 72, COLORS.text, 'center', 900, true);
  text(ctx, winner ? `${winner.name.toUpperCase()} WIN` : 'A SHARED POINT', 640, y + 172, 20, winner ? winner.kit : COLORS.muted, 'center', 800);

  const rows = [
    ['Shots', world.stats.shots[0], world.stats.shots[1]],
    ['Saves', world.stats.saves[0], world.stats.saves[1]],
    ['Passes', world.stats.passes[0], world.stats.passes[1]],
  ];
  const total = world.stats.possession[0] + world.stats.possession[1];
  const pa = total > 0.2 ? Math.round((world.stats.possession[0] / total) * 100) : 50;
  rows.push(['Possession', `${pa}%`, `${100 - pa}%`]);

  for (let i = 0; i < rows.length; i += 1) {
    const ry = y + 232 + i * 34;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.01)';
    roundRect(ctx, x + 150, ry - 13, 480, 26, 6);
    ctx.fill();
    text(ctx, rows[i][0], 640, ry, 11, COLORS.muted, 'center', 600);
    text(ctx, String(rows[i][1]), 640 - 96, ry, 14, TEAMS[0].kit, 'center', 800);
    text(ctx, String(rows[i][2]), 640 + 96, ry, 14, TEAMS[1].kit, 'center', 800);
  }

  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS SPACE OR CLICK TO PLAY AGAIN', 640, y + h - 42, 16, COLORS.gold, 'center', 800);
  ctx.globalAlpha = 1;
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(4,8,15,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(9,14,25,0.95)';
  roundRect(ctx, 470, 286, 340, 148, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,165,225,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'PAUSED', 640, 338, 34, COLORS.text, 'center', 800, true);
  text(ctx, 'Press P or Esc to resume', 640, 388, 13, COLORS.muted, 'center', 600);
}
