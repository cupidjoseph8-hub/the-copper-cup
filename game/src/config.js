// Every tuning number, colour and identity in one place. The game is drawn in a fixed
// 1280x720 logical space and scaled to the window, so no rule depends on the screen size.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const HUD = { height: 72 };
export const PITCH = { x: 74, y: 112, w: 1132, h: 528 };
PITCH.cx = PITCH.x + PITCH.w / 2;
PITCH.cy = PITCH.y + PITCH.h / 2;

export const GOAL = { mouth: 150, depth: 30, bar: 46, post: 5 };
export const MATCH_SECONDS = 120;

export const BALL = {
  radius: 8,
  friction: 0.62,
  airDrag: 0.16,
  gravity: 900,
  bounce: 0.58,
  maxSpeed: 1450,
  controlRadius: 20,
  tackleRadius: 18,
  passSpeedMin: 360,
  passSpeedMax: 760,
};

export const PLAYER = {
  radius: 12,
  accel: 1750,
  decel: 2400,
  maxSpeed: 224,
  sprintSpeed: 306,
  staminaDrain: 27,
  staminaRegen: 16,
  sprintFloor: 6,
  shotSpeedMin: 520,
  shotSpeedMax: 1080,
  turnRate: 13,
  controlCooldown: 0.35,
  tackleCooldown: 0.55,
};

export const TEAMS = [
  {
    id: 'A', name: 'Alder Rovers', short: 'ROVERS', initials: 'AR',
    kit: '#e63946', kitDark: '#a81f2c', trim: '#ffffff', shorts: '#f2f5fb', socks: '#e63946',
    gk: '#ffcf5c', gkDark: '#c3931a', accent: '#ffd166',
  },
  {
    id: 'B', name: 'Cobalt United', short: 'UNITED', initials: 'CU',
    kit: '#2f6df6', kitDark: '#1a44a8', trim: '#e8f0ff', shorts: '#0c1a3e', socks: '#2f6df6',
    gk: '#67e2a6', gkDark: '#2d9a68', accent: '#8ecbff',
  },
];

export const COLORS = {
  skyTop: '#070b16', skyMid: '#0f1a31', skyBottom: '#1c2d50',
  standBack: '#0c1424', standFront: '#16223a', standEdge: '#22314f',
  grassA: '#2f7d3a', grassB: '#378f42', grassDark: '#215a2a', grassEdge: '#1b4b24',
  line: 'rgba(241,251,241,0.94)', lineSoft: 'rgba(241,251,241,0.42)',
  goalPost: '#f7fbff', net: 'rgba(232,244,255,0.5)', netDark: 'rgba(180,205,235,0.35)',
  ball: '#ffffff', ballDark: '#20242c', ballLine: '#9aa4b4',
  hudBg: 'rgba(7,11,20,0.88)', hudEdge: 'rgba(120,165,225,0.28)',
  text: '#eef4ff', muted: '#9fb0c8', accent: '#6ee7ff', gold: '#ffd166',
  shadow: 'rgba(4,8,14,0.32)', white: '#ffffff', black: '#0a0d12',
  card: 'rgba(9,14,24,0.94)', cardEdge: 'rgba(120,165,225,0.35)',
  good: '#7bf1a8', warn: '#ffb454', bad: '#ff6b6b',
  floodlight: 'rgba(190,220,255,0.10)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** A short, original competition name shown on the title and full-time cards. */
export const CUP = { name: 'The Copper Cup', venue: 'Riverside Park' };
