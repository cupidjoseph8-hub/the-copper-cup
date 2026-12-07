// Boot and the one loop. Input is read every frame, the match advances in fixed 1/60 s
// steps, and the renderer paints whatever state is there. The game moves through a title
// screen, a live match with a goal celebration, a pause card and a full-time card.
//
// ?seed=N replays the same match. ?shot=cover|strike|goal|fulltime stages that scene,
// paints it once and sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, startMatch, stepWorld, switchControlled, tickEffects, STATE_FULL, STATE_PLAY, STATE_TITLE } from './world.js';
import { createRenderer } from './render/renderer.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261207;

const canvas = document.getElementById('game');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
world.audio = audio;

for (const type of ['pointerdown', 'keydown']) {
  window.addEventListener(type, () => audio.unlock(), { once: true });
}

if (shot) runShot(shot);
else runGame();

function runShot(name) {
  stageShot(name, world);
  for (let i = 0; i < 16; i += 1) tickEffects(world, STEP);
  if (name === 'goal') {
    world.effects.flash = 0.34;
    world.effects.netRipple = 0.88;
  }
  const pointer = { x: 900, y: 360 };
  requestAnimationFrame(() => {
    renderer.draw(world, pointer);
    window.__shotReady = true;
    window.__shotName = name;
  });
}

function runGame() {
  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    input.setView(renderer.view);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;

    let startedThisFrame = false;
    const state = world.match.state;
    const confirm = input.wasPressed('Space') || input.wasPressed('Enter') || input.pointer.justDown;
    if (confirm && (state === STATE_TITLE || state === STATE_FULL)) {
      startMatch(world);
      accumulator = 0;
      startedThisFrame = true;
    }
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      if (world.match.state === STATE_PLAY) world.match.state = 'paused';
      else if (world.match.state === 'paused') world.match.state = STATE_PLAY;
    }
    if ((input.wasPressed('KeyQ') || input.wasPressed('Tab')) && world.match.state === STATE_PLAY) {
      switchControlled(world);
    }

    const intent = {
      mx: input.axisX(),
      my: input.axisY(),
      sprint: input.sprinting(),
      aimX: input.pointer.x,
      aimY: input.pointer.y,
      aimActive: true,
      shootDown: input.pointer.down,
      shootReleased: input.pointer.justUp,
      passPressed: !startedThisFrame && input.wasPressed('Space'),
    };

    if (world.match.state === STATE_PLAY || world.match.state === STATE_TITLE || world.match.state === 'goal' || world.match.state === STATE_FULL) {
      accumulator += dt;
      let first = true;
      let guard = 0;
      while (accumulator >= STEP && guard < 8) {
        const stepIntent = first ? intent : { ...intent, shootReleased: false, passPressed: false };
        stepWorld(world, STEP, stepIntent);
        first = false;
        accumulator -= STEP;
        guard += 1;
      }
    } else {
      accumulator = 0;
    }

    renderer.draw(world, input.pointer);
    input.endFrame();
  }

  requestAnimationFrame(frame);
}
