// Keyboard and mouse input. Keys are tracked as a live set; clicks on the
// canvas are converted to world coordinates for autopilot targeting.

import { screenToWorld } from './render.js';

export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = {
    keys,
    get thrust() { return keys.has('KeyW') || keys.has('ArrowUp'); },
    get left() { return keys.has('KeyA') || keys.has('ArrowLeft'); },
    get right() { return keys.has('KeyD') || keys.has('ArrowRight'); },
    get brake() { return keys.has('KeyS') || keys.has('ArrowDown'); },
    get harvest() { return keys.has('KeyF'); },
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys.add(e.code);
    if (hooks.onKey) hooks.onKey(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const [wx, wy] = screenToWorld((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
    if (hooks.onWorldClick) hooks.onWorldClick(wx, wy);
  });

  return input;
}
