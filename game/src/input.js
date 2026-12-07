// Keyboard and mouse input. Held keys steer and sprint; one-shot presses (start, pass,
// switch, pause) are queued for the frame that reads them, so a fast tap is never lost.

const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'Space', 'Enter', 'KeyQ', 'Tab', 'KeyP', 'Escape', 'ShiftLeft', 'ShiftRight',
]);

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const pointer = { x: 640, y: 360, down: false, justDown: false, justUp: false };
  let view = { scale: 1, x: 0, y: 0 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  window.addEventListener('keydown', (event) => {
    if (!GAME_KEYS.has(event.code)) return;
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (!GAME_KEYS.has(event.code)) return;
    keys.delete(event.code);
    event.preventDefault();
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    pointer.justDown = true;
    canvas.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });
  window.addEventListener('pointerup', () => {
    if (!pointer.down) return;
    pointer.down = false;
    pointer.justUp = true;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    keys,
    pointer,
    setView(next) {
      view = next;
    },
    isDown(code) {
      return keys.has(code);
    },
    /** True once for a key pressed since the previous frame. */
    wasPressed(code) {
      return pressed.has(code);
    },
    /** -1 left, 1 right, 0 neither or both. */
    axisX() {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** -1 up, 1 down, 0 neither or both. */
    axisY() {
      const up = keys.has('ArrowUp') || keys.has('KeyW');
      const down = keys.has('ArrowDown') || keys.has('KeyS');
      return (down ? 1 : 0) - (up ? 1 : 0);
    },
    sprinting() {
      return keys.has('ShiftLeft') || keys.has('ShiftRight');
    },
    endFrame() {
      pressed.clear();
      pointer.justDown = false;
      pointer.justUp = false;
    },
  };
}
