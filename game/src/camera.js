// The camera: a follow view that rides with the SS Lumen so worlds loom
// large, and a chart view that frames the whole Aurelia Reach at once.
// render.js reads the eased values through view(); main.js steps them here.

import { clamp } from './rng.js';
import { WORLD_WIDTH, WORLD_HEIGHT } from './world.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const FOLLOW_ZOOM = 1.5;
export const CHART_ZOOM = Math.min(VIEW_W / WORLD_WIDTH, VIEW_H / WORLD_HEIGHT);

export function chartCamera() {
  return { mode: 'chart', x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, zoom: CHART_ZOOM };
}

export function setCameraMode(state, mode) {
  state.camera.mode = mode;
}

export function snapCameraToShip(state) {
  state.camera.x = state.ship.x;
  state.camera.y = state.ship.y;
  state.camera.zoom = state.camera.mode === 'chart' ? CHART_ZOOM : FOLLOW_ZOOM;
}

// Ease the camera toward its goal: the ship in follow mode, the system
// centre in chart mode. Called once per frame before drawing.
export function stepCamera(state, dt) {
  const cam = state.camera;
  const chart = cam.mode === 'chart';
  const goalX = chart ? WORLD_WIDTH / 2 : state.ship.x;
  const goalY = chart ? WORLD_HEIGHT / 2 : state.ship.y;
  const goalZoom = chart ? CHART_ZOOM : FOLLOW_ZOOM;
  const ease = 1 - Math.pow(0.002, dt);
  cam.x += (goalX - cam.x) * ease;
  cam.y += (goalY - cam.y) * ease;
  cam.zoom += (goalZoom - cam.zoom) * (1 - Math.pow(0.01, dt));
  if (!chart) {
    const halfW = VIEW_W / (2 * cam.zoom);
    const halfH = VIEW_H / (2 * cam.zoom);
    cam.x = clamp(cam.x, halfW - 320, WORLD_WIDTH - halfW + 320);
    cam.y = clamp(cam.y, halfH - 320, WORLD_HEIGHT - halfH + 320);
  }
}

// The live view transform render.js draws with this frame.
export function view(state) {
  const cam = state.camera;
  return {
    cx: cam.x,
    cy: cam.y,
    zoom: cam.zoom,
    chart: cam.mode === 'chart',
  };
}

export function worldToScreen(state, x, y) {
  const v = view(state);
  return [
    VIEW_W / 2 + (x - v.cx) * v.zoom,
    VIEW_H / 2 + (y - v.cy) * v.zoom,
  ];
}

export function screenToWorld(state, sx, sy) {
  const v = view(state);
  return [
    v.cx + (sx - VIEW_W / 2) / v.zoom,
    v.cy + (sy - VIEW_H / 2) / v.zoom,
  ];
}
