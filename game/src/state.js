// Game state: one object the whole game reads and writes.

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
      hull: 100,
      thrusting: false,
    },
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

export function missionDone(state) {
  return state.surveyedCount >= state.system.planets.length
    && state.cargoTotal >= CARGO_GOAL;
}

export function computeScore(state) {
  const res = resourceTotal(state.resources);
  const timeBonus = Math.max(0, 1200 - Math.floor(state.time) * 2);
  return state.resources.credits + res * 2 + state.surveyedCount * 150 + timeBonus;
}
