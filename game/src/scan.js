// Scanning, harvesting, anomalies, asteroid hits and docking at the station.
// Refits bend the ranges and rates through state.mods; finds announce
// themselves with a spark burst and a floating readout.

import { distance } from './rng.js';
import { addLog, addFloater, missionDone } from './state.js';
import { spawnBurst } from './ship.js';

const SCAN_RANGE = 260;
const SCAN_TIME = 1.4;
const HARVEST_RANGE = 110;
const HARVEST_RATE = 26;

export function scanRange(state) {
  return SCAN_RANGE * state.mods.scanRangeMul;
}

export function nearestPlanetInRange(state, range) {
  let best = null;
  let bestD = range;
  for (const p of state.system.planets) {
    const d = distance(state.ship.x, state.ship.y, p.x, p.y) - p.size;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function tryScan(state) {
  if (state.scan.active || state.over || state.complete) return false;
  const planet = nearestPlanetInRange(state, scanRange(state));
  if (!planet) return false;
  if (planet.surveyed) {
    addLog(state, `${planet.name} is already surveyed — hold F to harvest it.`, 'info');
    return false;
  }
  state.scan = { active: true, target: planet, progress: 0 };
  return true;
}

export function updateScan(state, dt, onSurveyed) {
  if (!state.scan.active) return;
  const planet = state.scan.target;
  const d = distance(state.ship.x, state.ship.y, planet.x, planet.y) - planet.size;
  if (d > scanRange(state) + 40) {
    state.scan = { active: false, target: null, progress: 0 };
    addLog(state, `Scan of ${planet.name} lost — drifted out of range.`, 'bad');
    return;
  }
  state.scan.progress += dt / (SCAN_TIME * state.mods.scanTimeMul);
  if (state.scan.progress >= 1) {
    state.scan = { active: false, target: null, progress: 0 };
    planet.surveyed = true;
    state.surveyedCount += 1;
    const sample = sampleYield(planet);
    collectResources(state, sample, `Survey sample from ${planet.name}`);
    spawnBurst(state, planet.x, planet.y, '#57d7f2', 26);
    addFloater(state, planet.x, planet.y - planet.size - 16,
      `${planet.name.toUpperCase()} SURVEYED`, '#9fe8ff');
    addLog(state, `Surveyed ${planet.name} (${planet.kind}). ${planet.blurb}`, 'find');
    if (onSurveyed) onSurveyed(planet);
  }
}

function sampleYield(planet) {
  const out = {};
  for (const [key, value] of Object.entries(planet.yield)) {
    out[key] = Math.round(value * 0.12);
  }
  return out;
}

export function updateHarvest(state, dt, holding) {
  const planet = nearestPlanetInRange(state, HARVEST_RANGE);
  if (!holding || !planet || !planet.surveyed || planet.remaining <= 0) {
    state.harvest = { active: false, target: null };
    return;
  }
  state.harvest = { active: true, target: planet };
  state.ship.fuel = Math.max(0, state.ship.fuel - 1.5 * dt);
  const take = Math.min(HARVEST_RATE * state.mods.harvestMul * dt, planet.remaining);
  planet.remaining -= take;
  const gained = {};
  const keys = Object.keys(planet.yield).filter((k) => planet.yield[k] > 0);
  const total = keys.reduce((s, k) => s + planet.yield[k], 0);
  for (const k of keys) gained[k] = take * (planet.yield[k] / total);
  collectResources(state, gained, null);
  if (planet.remaining <= 0.5) {
    addFloater(state, planet.x, planet.y - planet.size - 14,
      `${planet.name.toUpperCase()} MINED OUT`, '#ffd166');
    addLog(state, `${planet.name} is mined out — nothing left to harvest here.`, 'info');
  }
}

export function collectResources(state, amounts, label) {
  if (!state.carry) state.carry = {};
  let gained = 0;
  for (const [key, value] of Object.entries(amounts)) {
    // Keep the fractional part: a per-frame harvest gain is under one unit,
    // and flooring each frame would throw it away forever.
    const carried = (state.carry[key] ?? 0) + value;
    const whole = Math.floor(carried);
    state.carry[key] = carried - whole;
    if (whole <= 0) continue;
    if (key === 'fuel') {
      state.ship.fuel = Math.min(state.ship.fuelCap, state.ship.fuel + whole);
    } else if (key === 'hull') {
      state.ship.hull = Math.min(state.ship.hullCap, state.ship.hull + whole);
    } else if (key === 'credits') {
      state.resources.credits += whole;
    } else if (key in state.resources) {
      state.resources[key] += whole;
      gained += whole;
    }
  }
  if (gained > 0) state.cargoTotal += gained;
  if (label && gained > 0) addLog(state, `${label}: +${gained} units.`, 'good');
}

export function checkAnomalies(state, onFound) {
  for (const a of state.system.anomalies) {
    if (a.found) continue;
    if (distance(state.ship.x, state.ship.y, a.x, a.y) < 130) {
      a.found = true;
      addLog(state, `Anomaly found — ${a.name}. ${a.blurb}`, 'find');
      collectResources(state, a.reward, a.name);
      spawnBurst(state, a.x, a.y, '#ffd166', 30);
      addFloater(state, a.x, a.y - 44, a.name.toUpperCase(), '#ffd166');
      if (onFound) onFound(a);
    }
  }
}

export function checkAsteroids(state) {
  for (const rock of state.system.asteroids) {
    if (distance(state.ship.x, state.ship.y, rock.x, rock.y) < rock.r + 12) {
      state.ship.hull = Math.max(0, state.ship.hull - 9);
      state.ship.vx = (state.ship.x - rock.x) * 1.6;
      state.ship.vy = (state.ship.y - rock.y) * 1.6;
      rock.vx *= -1;
      rock.vy *= -1;
      spawnBurst(state, state.ship.x, state.ship.y, '#ff9a5a', 12);
      addLog(state, 'Hull strike! An asteroid clipped the SS Lumen (−9 hull).', 'bad');
      return true;
    }
  }
  return false;
}

export function updateDocking(state, onDocked) {
  const st = state.system.station;
  const near = distance(state.ship.x, state.ship.y, st.x, st.y) < 70;
  const slow = Math.hypot(state.ship.vx, state.ship.vy) < 60;
  if (near && slow && !state.docked) {
    state.docked = true;
    state.ship.fuel = state.ship.fuelCap;
    state.ship.hull = Math.min(state.ship.hullCap, state.ship.hull + 40);
    spawnBurst(state, st.x, st.y, '#7ee081', 18);
    addLog(state, 'Docked at Meridian Station — tanks full, hull patched. Press B to refit.', 'good');
    if (missionDone(state)) {
      state.complete = true;
      if (onDocked) onDocked();
    }
  } else if (!near) {
    state.docked = false;
  }
}
