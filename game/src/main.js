// Starlight Survey — bootstrap and game loop. Wires input, flight, scanning,
// the camera, hazard events, station refits, the codex, the HUD and the
// screenshot presets together.

import { createGameState, addLog, updateFloaters } from './state.js';
import { updateSystem } from './world.js';
import { updateShip, updateParticles, nearestBody } from './ship.js';
import {
  tryScan, updateScan, updateHarvest, checkAnomalies, checkAsteroids, updateDocking,
} from './scan.js';
import { drawWorld } from './render.js';
import {
  updateHud, showToast, showSurveyPanel, hideSurveyPanel, showEndOverlay, hideEndOverlay,
} from './hud.js';
import { createInput } from './input.js';
import * as audio from './audio.js';
import { applyShotPreset } from './shots.js';
import { stepCamera, setCameraMode, snapCameraToShip, screenToWorld } from './camera.js';
import { EVENTS, eventForTrigger, openEvent, resolveEvent } from './events.js';
import { buyUpgrade, renderStationPanel } from './upgrades.js';
import { renderCodexPanel } from './codex.js';

const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
const shot = params.get('shot');
const seed = seedParam ? parseInt(seedParam, 10) : (Math.random() * 1e9) | 0;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Test hook for automated play-testing (headless Chrome drives the game
// through this): reads the live state, never changes the game itself.
window.__starlight = () => state;

let state = createGameState(seed);
let strandedTimer = 0;

function uiOpen() {
  return Boolean(state.ui.event || state.ui.codexOpen || state.ui.stationOpen);
}

// ---------- panels ----------

function openStation() {
  if (!state.docked && !state.complete) {
    showToast(state, 'The refit bay is at Meridian Station — dock there first.');
    return;
  }
  state.ui.stationOpen = true;
  renderStationPanel(state);
  document.getElementById('station').classList.remove('hidden');
}

function closeStation() {
  state.ui.stationOpen = false;
  document.getElementById('station').classList.add('hidden');
}

function toggleCodex() {
  state.ui.codexOpen = !state.ui.codexOpen;
  if (state.ui.codexOpen) {
    renderCodexPanel(state);
    document.getElementById('codex').classList.remove('hidden');
  } else {
    document.getElementById('codex').classList.add('hidden');
  }
}

function closeCodex() {
  state.ui.codexOpen = false;
  document.getElementById('codex').classList.add('hidden');
}

function toggleChart() {
  const next = state.camera.mode === 'chart' ? 'follow' : 'chart';
  setCameraMode(state, next);
  showToast(state, next === 'chart' ? 'Full chart — the whole Reach.' : 'Follow cam — riding with the Lumen.');
}

// The modal modules render their own buttons; their clicks land here.
window.__starlightBuy = (id) => {
  const message = buyUpgrade(state, id);
  renderStationPanel(state);
  updateHud(state);
  showToast(state, message);
  audio.playCollect();
};

window.__starlightEventChoice = (index) => {
  const result = resolveEvent(state, index);
  if (result) {
    showToast(state, 'Decision logged in the ship’s record.');
    audio.playSurvey();
    updateHud(state);
  }
};

function maybeEvent(type, id) {
  const event = eventForTrigger(state, type, id);
  if (!event) return;
  hideSurveyPanel();
  openEvent(state, event);
  audio.playAlarm();
}

// ---------- game flow ----------

function startGame() {
  document.getElementById('start').classList.add('hidden');
  hideEndOverlay();
  hideSurveyPanel();
  state.started = true;
  state.paused = false;
  snapCameraToShip(state);
  audio.ensureAudio();
  if (state.log.length === 0) {
    addLog(state, 'SS Lumen launched from Meridian Station.', 'info');
    addLog(state, 'Mission: survey all 8 worlds, haul 500 units, come home.', 'info');
  }
  showToast(state, 'Survey under way — fly to a world and press E to scan it.');
}

function restart() {
  const nextSeed = shot ? seed : (Math.random() * 1e9) | 0;
  state = createGameState(nextSeed);
  strandedTimer = 0;
  document.getElementById('end').classList.add('hidden');
  document.getElementById('survey').classList.add('hidden');
  document.getElementById('station').classList.add('hidden');
  document.getElementById('codex').classList.add('hidden');
  document.getElementById('event').classList.add('hidden');
  if (shot) {
    setupShot();
  } else {
    document.getElementById('start').classList.remove('hidden');
  }
  updateHud(state);
}

function endGame(won, reason) {
  state.over = !won;
  state.complete = won;
  state.endReason = reason || '';
  audio.stopThrust();
  if (!won) audio.playAlarm();
  showEndOverlay(state, won);
}

function setupShot() {
  const actions = applyShotPreset(state, shot);
  document.getElementById('start').classList.add('hidden');
  if (actions.openSurvey) showSurveyPanel(actions.openSurvey);
  if (actions.showEvent) {
    const event = EVENTS.find((e) => e.id === actions.showEvent);
    if (event) openEvent(state, event);
  }
  if (actions.openStation) {
    state.ui.stationOpen = true;
    renderStationPanel(state);
    document.getElementById('station').classList.remove('hidden');
  }
  if (actions.openCodex) {
    state.ui.codexOpen = true;
    renderCodexPanel(state);
    document.getElementById('codex').classList.remove('hidden');
  }
  if (actions.showEnd) showEndOverlay(state, true);
  updateHud(state);
}

const input = createInput(canvas, {
  toWorld: (sx, sy) => screenToWorld(state, sx, sy),
  onKey(code) {
    audio.ensureAudio();
    if (code === 'Enter' && !state.started) { startGame(); return; }
    if (!state.started) return;
    if (state.ui.event) {
      if (code === 'Digit1') window.__starlightEventChoice(0);
      if (code === 'Digit2') window.__starlightEventChoice(1);
      return;
    }
    if (code === 'Tab') { toggleChart(); return; }
    if (code === 'KeyC') { toggleCodex(); return; }
    if (code === 'KeyB') {
      if (state.ui.stationOpen) closeStation();
      else openStation();
      return;
    }
    if (code === 'Escape') {
      hideSurveyPanel();
      closeStation();
      closeCodex();
      return;
    }
    if (uiOpen()) return;
    if (code === 'KeyE') {
      if (tryScan(state)) {
        audio.playScan();
      } else if (!state.scan.active) {
        showToast(state, 'No unsurveyed world in scan range — fly closer.');
      }
    }
    if (code === 'KeyP') {
      state.paused = !state.paused;
      showToast(state, state.paused ? 'Paused — press P to resume.' : 'Survey resumed.');
    }
    if (code === 'KeyM') {
      state.soundOn = !state.soundOn;
      audio.setMuted(!state.soundOn);
      showToast(state, state.soundOn ? 'Sound on.' : 'Sound off.');
    }
    if (code === 'KeyR') restart();
  },
  onWorldClick(wx, wy) {
    audio.ensureAudio();
    if (!state.started || state.over || state.complete || uiOpen()) return;
    const hit = nearestBody(state, wx, wy, 420);
    if (hit) {
      const target = hit.body;
      state.autopilot = {
        x: target.x, y: target.y,
        radius: target.size || target.radius || 24,
        name: target.name || 'Meridian Station',
      };
      showToast(state, `Autopilot set — ${state.autopilot.name}.`);
    } else {
      state.autopilot = null;
    }
  },
});

document.getElementById('launch').addEventListener('click', startGame);
document.getElementById('again').addEventListener('click', restart);
document.getElementById('survey-close').addEventListener('click', hideSurveyPanel);
document.getElementById('station-close').addEventListener('click', closeStation);
document.getElementById('codex-close').addEventListener('click', closeCodex);
document.getElementById('btn-station').addEventListener('click', () => {
  if (state.ui.stationOpen) closeStation();
  else openStation();
});
document.getElementById('btn-codex').addEventListener('click', toggleCodex);
document.getElementById('btn-chart').addEventListener('click', toggleChart);

function frame(now) {
  requestAnimationFrame(frame);
  const dt = 0.016;
  if (state.started && !state.paused && !state.over && !state.complete && !uiOpen()) {
    state.time += dt;
    state.solClock += dt;
    if (state.solClock >= 60) {
      state.solClock -= 60;
      state.sol += 1;
    }
    updateSystem(state.system, dt);
    updateShip(state, input, dt);
    updateParticles(state, dt);
    updateFloaters(state, dt);
    updateScan(state, dt, (planet) => {
      audio.playSurvey();
      showSurveyPanel(planet);
      showToast(state, `${planet.name} surveyed — hold F nearby to harvest it.`);
      maybeEvent('survey', planet.id);
    });
    updateHarvest(state, dt, input.harvest);
    checkAnomalies(state, (anomaly) => {
      audio.playCollect();
      maybeEvent('anomaly', anomaly.id);
    });
    if (checkAsteroids(state)) audio.playAlarm();
    updateDocking(state, () => {
      audio.playDock();
      showToast(state, 'All worlds surveyed, cargo home — mission complete!');
      showEndOverlay(state, true);
    });

    if (state.ship.thrusting) audio.startThrust();
    else audio.stopThrust();

    // Out of fuel and barely moving, away from the station: stranded.
    const speed = Math.hypot(state.ship.vx, state.ship.vy);
    if (state.ship.fuel <= 0 && speed < 10 && !state.docked) {
      strandedTimer += dt;
      if (strandedTimer > 4) endGame(false, 'Out of fuel, adrift in the dark between worlds.');
    } else {
      strandedTimer = 0;
    }
    if (state.ship.hull <= 0) {
      endGame(false, 'Hull failure — the SS Lumen broke apart in the asteroid belt.');
    }
    if (state.ship.fuel <= 0 && !state.warnedFuel) {
      state.warnedFuel = true;
      addLog(state, 'Fuel empty! Drift to the station or an anomaly — or restart (R).', 'bad');
      audio.playAlarm();
    }
  } else if (state.started) {
    audio.stopThrust();
  }
  if (state.started && !shot) stepCamera(state, dt);
  drawWorld(ctx, state);
  updateHud(state);
}

if (shot) {
  setupShot();
} else {
  addLog(state, 'Welcome aboard the SS Lumen. Press LAUNCH SURVEY when ready.', 'info');
}
updateHud(state);
requestAnimationFrame(frame);
