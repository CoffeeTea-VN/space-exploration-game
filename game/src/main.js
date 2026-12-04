// Starlight Survey — bootstrap and game loop. Wires input, flight, scanning,
// the HUD and the screenshot presets together.

import { createGameState, addLog, missionDone } from './state.js';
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

function startGame() {
  document.getElementById('start').classList.add('hidden');
  hideEndOverlay();
  hideSurveyPanel();
  state.started = true;
  state.paused = false;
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
  if (actions.showEnd) showEndOverlay(state, true);
}

const input = createInput(canvas, {
  onKey(code) {
    audio.ensureAudio();
    if (code === 'Enter' && !state.started) { startGame(); return; }
    if (!state.started) return;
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
    if (code === 'Escape') hideSurveyPanel();
  },
  onWorldClick(wx, wy) {
    audio.ensureAudio();
    if (!state.started || state.over || state.complete) return;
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

function frame(now) {
  requestAnimationFrame(frame);
  const dt = 0.016;
  if (state.started && !state.paused && !state.over && !state.complete) {
    state.time += dt;
    state.solClock += dt;
    if (state.solClock >= 60) {
      state.solClock -= 60;
      state.sol += 1;
    }
    updateSystem(state.system, dt);
    updateShip(state, input, dt);
    updateParticles(state, dt);
    updateScan(state, dt, (planet) => {
      audio.playSurvey();
      showSurveyPanel(planet);
      showToast(state, `${planet.name} surveyed — hold F nearby to harvest it.`);
    });
    updateHarvest(state, dt, input.harvest);
    checkAnomalies(state, () => audio.playCollect());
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
    if (state.ship.fuel <= 0 && state.ship.fuel > -1 && !state.warnedFuel) {
      state.warnedFuel = true;
      addLog(state, 'Fuel empty! Drift to the station or an anomaly — or restart (R).', 'bad');
      audio.playAlarm();
    }
  }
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
