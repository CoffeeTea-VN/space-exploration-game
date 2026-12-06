// Station refits: dock at Meridian Station and spend credits and titanium
// on the SS Lumen. Every refit bends a number the flight code reads — tank
// size, hull plating, scan reach, scoop rate, drive tune — so what you haul
// home decides how the next leg of the survey flies.

import { addLog, addFloater } from './state.js';

export const UPGRADES = [
  {
    id: 'tanks', name: 'Extended Tanks', max: 2,
    desc: 'Bolt-on tankage. +50 fuel capacity per level.',
    cost: (lvl) => ({ credits: 60 + lvl * 40, titanium: 10 }),
    apply(state) { state.ship.fuelCap += 50; state.ship.fuel = state.ship.fuelCap; },
  },
  {
    id: 'plating', name: 'Reinforced Plating', max: 2,
    desc: 'Titanium weave over the hull. +40 hull capacity per level.',
    cost: (lvl) => ({ credits: 40 + lvl * 30, titanium: 25 }),
    apply(state) { state.ship.hullCap += 40; state.ship.hull = Math.min(state.ship.hullCap, state.ship.hull + 40); },
  },
  {
    id: 'array', name: 'Survey Array Mk II', max: 2,
    desc: 'A wider ear. Scan range +35% and scans run 30% faster per level.',
    cost: (lvl) => ({ credits: 70 + lvl * 50, titanium: 5 }),
    apply(state) { state.mods.scanRangeMul *= 1.35; state.mods.scanTimeMul *= 0.7; },
  },
  {
    id: 'scoop', name: 'Cargo Scoop', max: 2,
    desc: 'A hungrier harvest beam. +45% harvest rate per level.',
    cost: (lvl) => ({ credits: 50 + lvl * 40, titanium: 15 }),
    apply(state) { state.mods.harvestMul *= 1.45; },
  },
  {
    id: 'drive', name: 'Ion Drive Tune', max: 2,
    desc: 'A cleaner burn. +18% thrust and −20% fuel use per level.',
    cost: (lvl) => ({ credits: 80 + lvl * 60, titanium: 20 }),
    apply(state) { state.mods.thrustMul *= 1.18; state.mods.fuelUseMul *= 0.8; },
  },
];

export function levelOf(state, upgrade) {
  return state.upgradeLevels[upgrade.id] || 0;
}

export function canAfford(state, upgrade) {
  const lvl = levelOf(state, upgrade);
  if (lvl >= upgrade.max) return false;
  const cost = upgrade.cost(lvl);
  return state.resources.credits >= cost.credits && state.resources.titanium >= cost.titanium;
}

export function buyUpgrade(state, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (!upgrade) return 'No such refit on the manifest.';
  const lvl = levelOf(state, upgrade);
  if (lvl >= upgrade.max) return `${upgrade.name} is already at its final mark.`;
  const cost = upgrade.cost(lvl);
  if (state.resources.credits < cost.credits || state.resources.titanium < cost.titanium) {
    return `Not enough in the hold for ${upgrade.name} — it takes ${cost.credits} credits and ${cost.titanium} titanium.`;
  }
  state.resources.credits -= cost.credits;
  state.resources.titanium -= cost.titanium;
  state.upgradeLevels[upgrade.id] = lvl + 1;
  upgrade.apply(state);
  addLog(state, `Refit installed at Meridian Station: ${upgrade.name} Mk ${lvl + 2} (−${cost.credits} credits, −${cost.titanium} titanium).`, 'good');
  addFloater(state, state.system.station.x, state.system.station.y - 30,
    `${upgrade.name.toUpperCase()} INSTALLED`, '#7ee081');
  return `${upgrade.name} installed. The Lumen flies different now.`;
}

export function renderStationPanel(state) {
  const list = document.getElementById('station-list');
  list.innerHTML = '';
  for (const upgrade of UPGRADES) {
    const lvl = levelOf(state, upgrade);
    const maxed = lvl >= upgrade.max;
    const cost = maxed ? null : upgrade.cost(lvl);
    const row = document.createElement('div');
    row.className = 'upgrade-row';
    const pips = '●'.repeat(lvl) + '○'.repeat(upgrade.max - lvl);
    row.innerHTML = `
      <div class="upgrade-main">
        <div class="upgrade-name">${upgrade.name} <span class="pips">${pips}</span></div>
        <div class="upgrade-desc">${upgrade.desc}</div>
      </div>
      <button class="buy-button" ${maxed || !canAfford(state, upgrade) ? 'disabled' : ''}>
        ${maxed ? 'MAX' : `${cost.credits} CR · ${cost.titanium} TI`}
      </button>`;
    const btn = row.querySelector('.buy-button');
    btn.addEventListener('click', () => {
      if (window.__starlightBuy) window.__starlightBuy(upgrade.id);
    });
    list.appendChild(row);
  }
  document.getElementById('station-hold').textContent =
    `In the hold: ${Math.floor(state.resources.credits)} credits · ${Math.floor(state.resources.titanium)} titanium`;
}
