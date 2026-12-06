// The DOM interface: resource figures, the discovery log, the survey panel,
// toasts and the end-of-mission overlay.

import { CARGO_GOAL, computeScore, resourceTotal } from './state.js';

const RESOURCE_LABELS = {
  titanium: 'Titanium',
  helium: 'Helium-3',
  xeno: 'Xenocrystal',
  water: 'Water ice',
};

function $(id) {
  return document.getElementById(id);
}

function fmtClock(seconds) {
  const total = Math.floor(seconds);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function formatLogTime(entry) {
  return `SOL ${entry.sol} ${fmtClock(entry.clock)}`;
}

export function updateHud(state) {
  const ship = state.ship;
  $('res-fuel').querySelector('.res-value').textContent = Math.ceil(ship.fuel);
  $('res-fuel').querySelector('.res-bar i').style.width = `${(ship.fuel / ship.fuelCap) * 100}%`;
  $('res-fuel').classList.toggle('low', ship.fuel < ship.fuelCap * 0.25);
  $('res-hull').querySelector('.res-value').textContent = Math.ceil(ship.hull);
  $('res-hull').querySelector('.res-bar i').style.width = `${(ship.hull / ship.hullCap) * 100}%`;
  $('res-hull').classList.toggle('low', ship.hull < ship.hullCap * 0.3);
  $('res-titanium').textContent = Math.floor(state.resources.titanium);
  $('res-helium').textContent = Math.floor(state.resources.helium);
  $('res-xeno').textContent = Math.floor(state.resources.xeno);
  $('res-water').textContent = Math.floor(state.resources.water);
  $('res-credits').textContent = Math.floor(state.resources.credits);
  $('res-surveyed').textContent = `${state.surveyedCount} / ${state.system.planets.length}`;
  $('res-score').textContent = computeScore(state);
  $('clock').textContent = `SOL ${state.sol} · ${fmtClock(state.solClock)}`;

  $('obj-survey').textContent = `${state.surveyedCount}/${state.system.planets.length}`;
  $('obj-cargo').textContent = `${Math.floor(state.cargoTotal)}/${CARGO_GOAL}`;
  const surveyDone = state.surveyedCount >= state.system.planets.length;
  const cargoDone = state.cargoTotal >= CARGO_GOAL;
  document.querySelector('[data-obj="survey"]').classList.toggle('done', surveyDone);
  document.querySelector('[data-obj="cargo"]').classList.toggle('done', cargoDone);
  document.querySelector('[data-obj="return"]').classList.toggle('done', state.complete);

  renderLog(state);
}

export function renderLog(state) {
  const ul = $('log');
  const items = state.log.slice(0, 8);
  ul.innerHTML = items
    .map((e) => `<li class="kind-${e.kind}"><span class="log-time">${formatLogTime(e)}</span>${escapeHtml(e.text)}</li>`)
    .join('');
}

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function showToast(state, text) {
  state.toast = text;
  state.toastUntil = state.time + 3;
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3000);
}

export function showSurveyPanel(planet) {
  $('survey-title').textContent = `${planet.name} — ${planet.kind}`;
  $('survey-blurb').textContent = planet.blurb;
  const rows = Object.entries(planet.yield)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `<tr><td>${RESOURCE_LABELS[k]}</td><td>${v} units</td></tr>`)
    .join('');
  $('survey-table').innerHTML = rows || '<tr><td>Nothing to harvest here.</td><td>—</td></tr>';
  $('survey-note').textContent = planet.remaining > 0
    ? `Hold F near ${planet.name} to harvest ${Math.floor(planet.remaining)} units still in the ground.`
    : `${planet.name} is mined out.`;
  $('survey').classList.remove('hidden');
}

export function hideSurveyPanel() {
  $('survey').classList.add('hidden');
}

export function showEndOverlay(state, won) {
  state.score = computeScore(state);
  $('end-kicker').textContent = won ? 'MISSION COMPLETE' : 'MISSION FAILED';
  $('end-title').textContent = won
    ? 'The Reach is mapped.'
    : state.endReason || 'The SS Lumen is lost.';
  $('end-text').textContent = won
    ? `All eight worlds surveyed, ${Math.floor(state.cargoTotal)} units hauled home, and the SS Lumen docked safe at Meridian Station on Sol ${state.sol}. The Aurelia Reach finally has a map.`
    : 'The survey ends here — but the Reach keeps its secrets for the next crew.';
  const res = resourceTotal(state.resources);
  $('end-table').innerHTML = [
    ['Worlds surveyed', `${state.surveyedCount} / ${state.system.planets.length}`],
    ['Resources collected', `${Math.floor(state.cargoTotal)} units`],
    ['Credits earned', `${Math.floor(state.resources.credits)}`],
    ['Time in the Reach', `Sol ${state.sol} · ${fmtClock(state.solClock)}`],
    ['Final score', `${state.score}`],
  ].map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('');
  $('end').classList.remove('hidden');
}

export function hideEndOverlay() {
  $('end').classList.add('hidden');
}
