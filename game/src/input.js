// Keyboard and mouse input. One object owns the key state; each frame the game
// pulls a fresh control snapshot for each fighter (held directions, edge-triggered
// attacks) and the menu pulls confirm / pause / restart edges and mouse clicks.
import { KEYS, KEY_CONFIRM, KEY_PAUSE, KEY_RESTART } from './config.js';

const CONFIRM_CODES = new Set([KEY_CONFIRM, 'Space']);
const PAUSE_CODES = new Set([KEY_PAUSE, 'Escape']);
const RESTART_CODES = new Set([KEY_RESTART]);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];

  function logicalPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });
  canvas.addEventListener('mousedown', (event) => {
    clicks.push(logicalPoint(event.clientX, event.clientY));
  });

  function readControls(mapping) {
    return {
      left: held.has(mapping.left),
      right: held.has(mapping.right),
      leftEdge: pressed.has(mapping.left),
      rightEdge: pressed.has(mapping.right),
      jump: pressed.has(mapping.jump),
      block: held.has(mapping.block),
      light: pressed.has(mapping.light),
      heavy: pressed.has(mapping.heavy),
      special: pressed.has(mapping.special),
    };
  }

  return {
    /** Per-fighter controls for this frame; attack keys are edge-triggered. */
    controls() {
      return { p1: readControls(KEYS.p1), p2: readControls(KEYS.p2) };
    },
    /** Menu / system edges since the last call; each is consumed once. */
    takeActions() {
      const actions = {
        confirm: false,
        pause: false,
        restart: false,
        up: pressed.has('ArrowUp') || pressed.has('KeyW'),
        down: pressed.has('ArrowDown') || pressed.has('KeyS'),
        left: pressed.has('ArrowLeft') || pressed.has('KeyA'),
        right: pressed.has('ArrowRight') || pressed.has('KeyD'),
        clicks: clicks.splice(0, clicks.length),
      };
      for (const code of CONFIRM_CODES) if (pressed.has(code)) actions.confirm = true;
      for (const code of PAUSE_CODES) if (pressed.has(code)) actions.pause = true;
      for (const code of RESTART_CODES) if (pressed.has(code)) actions.restart = true;
      pressed.clear();
      return actions;
    },
    /** Clear any edges without reading them (used when switching screens). */
    flush() {
      pressed.clear();
      clicks.length = 0;
    },
  };
}
