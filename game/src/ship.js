// Ship flight: thrust, steering, braking, drift and the autopilot.

import { clamp, distance } from './rng.js';
import { WORLD_WIDTH, WORLD_HEIGHT } from './world.js';

const THRUST = 260;
const TURN = 3.4;
const MAX_SPEED = 340;
const FUEL_PER_SECOND = 5;

export function updateShip(state, input, dt) {
  const ship = state.ship;
  ship.thrusting = false;

  if (state.autopilot) {
    steerAutopilot(state, dt);
  } else {
    if (input.left) ship.angle -= TURN * dt;
    if (input.right) ship.angle += TURN * dt;
    if (input.thrust && ship.fuel > 0) applyThrust(state, dt);
    if (input.brake) {
      ship.vx *= Math.pow(0.12, dt);
      ship.vy *= Math.pow(0.12, dt);
    }
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Gentle drag so the ship settles; space is not quite frictionless here.
  ship.vx *= Math.pow(0.995, dt * 60);
  ship.vy *= Math.pow(0.995, dt * 60);

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }

  // Bounce softly off the edge of the charted Reach.
  if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_WIDTH - 30) { ship.x = WORLD_WIDTH - 30; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 30) { ship.y = 30; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_HEIGHT - 30) { ship.y = WORLD_HEIGHT - 30; ship.vy = -Math.abs(ship.vy) * 0.5; }

  spawnExhaust(state, dt);
}

function applyThrust(state, dt) {
  const ship = state.ship;
  ship.vx += Math.cos(ship.angle) * THRUST * dt;
  ship.vy += Math.sin(ship.angle) * THRUST * dt;
  ship.fuel = Math.max(0, ship.fuel - FUEL_PER_SECOND * dt);
  ship.thrusting = true;
}

function steerAutopilot(state, dt) {
  const ship = state.ship;
  const target = state.autopilot;
  const d = distance(ship.x, ship.y, target.x, target.y);
  if (d < target.radius + 70) {
    state.autopilot = null;
    return;
  }
  const want = Math.atan2(target.y - ship.y, target.x - ship.x);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  ship.angle += clamp(diff, -TURN * dt, TURN * dt);
  if (Math.abs(diff) < 0.6 && ship.fuel > 0) applyThrust(state, dt);
  else {
    ship.vx *= Math.pow(0.2, dt);
    ship.vy *= Math.pow(0.2, dt);
  }
}

function spawnExhaust(state, dt) {
  const ship = state.ship;
  if (!ship.thrusting) return;
  const backX = ship.x - Math.cos(ship.angle) * 16;
  const backY = ship.y - Math.sin(ship.angle) * 16;
  state.particles.push({
    x: backX, y: backY,
    vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 40,
    vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 40,
    life: 0.5, maxLife: 0.5, size: 3.5,
  });
  if (state.particles.length > 240) state.particles.splice(0, state.particles.length - 240);
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

export function nearestBody(state, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of state.system.planets) {
    const d = distance(x, y, p.x, p.y) - p.size;
    if (d < bestD) { bestD = d; best = { kind: 'planet', body: p }; }
  }
  const st = state.system.station;
  const ds = distance(x, y, st.x, st.y) - st.radius;
  if (ds < bestD) { bestD = ds; best = { kind: 'station', body: st }; }
  for (const a of state.system.anomalies) {
    const da = distance(x, y, a.x, a.y) - 24;
    if (da < bestD) { bestD = da; best = { kind: 'anomaly', body: a }; }
  }
  return best;
}
