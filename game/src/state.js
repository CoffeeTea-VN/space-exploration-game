// Game state: one object the whole game reads and writes. It also carries
// the camera, the ship's upgrade modifiers and the floating reward texts.

import { makeRng } from './rng.js';
import { buildSystem } from './world.js';

export const CARGO_GOAL = 500;

export function createGameState(seed) {
  const rng = makeRng(seed);
  const system = buildSystem(rng);
  const home = system.planets[0];
  return {
    seed,
    rng,
    system,
    started: false,
    paused: false,
    over: false,
    complete: false,
    endReason: '',
    time: 0,
    sol: 1,
    solClock: 0,
    ship: {
      x: home.x + 150,
      y: home.y + 40,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      fuel: 100,
      fuelCap: 100,
      hull: 100,
      hullCap: 100,
      thrusting: false,
    },
    // Upgrade modifiers, all 1 until the station refit changes them. The
    // refit screen (upgrades.js) is the only writer of these.
    mods: {
      scanRangeMul: 1,
      scanTimeMul: 1,
      harvestMul: 1,
      thrustMul: 1,
      fuelUseMul: 1,
    },
    upgradeLevels: {},
    // Camera: 'follow' tracks the ship up close, 'chart' shows the whole
    // Reach at once. x/y/zoom ease toward the goal every frame (camera.js).
    camera: {
      mode: 'follow',
      x: home.x + 150,
      y: home.y + 40,
      zoom: 1,
    },
    // Modal layers: while any of these is set the world holds still.
    ui: { event: null, codexOpen: false, stationOpen: false },
    eventsSeen: {},
    resources: { titanium: 0, helium: 0, xeno: 0, water: 0, credits: 0 },
    cargoTotal: 0,
    // Fractional gains not yet whole: harvest credits fractions every frame,
    // so they wait here until they add up to a whole unit.
    carry: {},
    surveyedCount: 0,
    log: [],
    scan: { active: false, target: null, progress: 0 },
    harvest: { active: false, target: null },
    autopilot: null,
    particles: [],
    floaters: [],
    toast: '',
    toastUntil: 0,
    docked: false,
    score: 0,
    soundOn: true,
  };
}

export function resourceTotal(resources) {
  return resources.titanium + resources.helium + resources.xeno + resources.water;
}

export function addLog(state, text, kind) {
  const entry = { sol: state.sol, clock: state.solClock, text, kind: kind || 'info' };
  state.log.unshift(entry);
  if (state.log.length > 40) state.log.length = 40;
}

// A short-lived reward readout that rises off a world and fades — the moment
// a discovery "lands" on screen.
export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || '#7ee081', life: 2.2, maxLife: 2.2 });
  if (state.floaters.length > 12) state.floaters.splice(0, state.floaters.length - 12);
}

export function updateFloaters(state, dt) {
  for (const f of state.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
}

export function missionDone(state) {
  return state.surveyedCount >= state.system.planets.length
    && state.cargoTotal >= CARGO_GOAL;
}

export function computeScore(state) {
  const res = resourceTotal(state.resources);
  const timeBonus = Math.max(0, 1200 - Math.floor(state.time) * 2);
  const refitBonus = Object.values(state.upgradeLevels).reduce((s, n) => s + n, 0) * 40;
  return state.resources.credits + res * 2 + state.surveyedCount * 150 + timeBonus + refitBonus;
}
