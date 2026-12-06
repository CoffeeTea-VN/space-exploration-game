// Hazard events: the Reach pushes back. A first survey or a found anomaly
// can spring a choice with a real trade-off — nerve against hull, fuel
// against fortune. Each event fires once per run, and the world holds
// still while the captain decides (keys 1 / 2, or click).

import { addLog, addFloater } from './state.js';
import { collectResources } from './scan.js';
import { spawnBurst } from './ship.js';

// trigger: { type: 'survey' | 'anomaly', id } — matched in main.js.
export const EVENTS = [
  {
    id: 'cinderfall-vent', trigger: { type: 'survey', id: 'cinderfall' },
    title: 'CINDERFALL — THE GROUND ANSWERS',
    text: 'The survey pulse wakes a lava vent directly under the Lumen. Molten titanium is spraying into the sky — a fortune, if the ship can take the heat.',
    choices: [
      {
        label: 'Ride the eruption', detail: '−14 hull · +34 titanium',
        apply(state) {
          state.ship.hull = Math.max(1, state.ship.hull - 14);
          collectResources(state, { titanium: 34 }, null);
          state.cargoTotal += 34;
          return 'The Lumen rode the fire fountain and scooped 34 titanium out of the sky (−14 hull).';
        },
      },
      {
        label: 'Pull away', detail: 'Safe · Cinderfall keeps 25 units buried',
        apply(state) {
          const p = state.system.planets.find((w) => w.id === 'cinderfall');
          p.remaining = Math.max(0, p.remaining - 25);
          return 'The Lumen pulled clear. The vent buries 25 units of Cinderfall under fresh rock.';
        },
      },
    ],
  },
  {
    id: 'zephyria-storm', trigger: { type: 'survey', id: 'zephyria' },
    title: 'ZEPHYRIA — A STORM THE SIZE OF A CONTINENT',
    text: 'The survey resolves a storm cell rich in helium-3, spinning straight for the scoop run. Inside it the clouds are dense enough to fill the tanks in one pass.',
    choices: [
      {
        label: 'Dive into the storm', detail: '−16 hull · +44 helium-3',
        apply(state) {
          state.ship.hull = Math.max(1, state.ship.hull - 16);
          collectResources(state, { helium: 44 }, null);
          state.cargoTotal += 44;
          return 'Buffeted half to pieces, the Lumen surfed the storm and came out heavy with helium-3 (−16 hull).';
        },
      },
      {
        label: 'Skirt the clouds', detail: 'Safe · +8 helium-3 from the calm layer',
        apply(state) {
          collectResources(state, { helium: 8 }, null);
          state.cargoTotal += 8;
          return 'A cautious scoop along the calm layer: 8 helium-3, and not a scratch on the paint.';
        },
      },
    ],
  },
  {
    id: 'glacies-whiteout', trigger: { type: 'survey', id: 'glacies' },
    title: 'GLACIES — WHITEOUT ON THE ICE',
    text: 'A whiteout is rolling over the ice fields. The richest ice seam sits right in its path — harvest blind and fast, or wait it out and burn fuel holding station.',
    choices: [
      {
        label: 'Cut ice in the whiteout', detail: '+38 water ice · −10 fuel in the struggle',
        apply(state) {
          state.ship.fuel = Math.max(0, state.ship.fuel - 10);
          collectResources(state, { water: 38 }, null);
          state.cargoTotal += 38;
          return 'Lasers sang in the storm: 38 water ice cut blind, at the cost of 10 fuel holding position.';
        },
      },
      {
        label: 'Wait for clear sky', detail: '−6 fuel holding station · nothing lost',
        apply(state) {
          state.ship.fuel = Math.max(0, state.ship.fuel - 6);
          return 'The Lumen held station through the whiteout (−6 fuel) and kept her lines clean.';
        },
      },
    ],
  },
  {
    id: 'obsidiana-caves', trigger: { type: 'survey', id: 'obsidiana' },
    title: 'OBSIDIANA — SOMETHING MOVES IN THE CAVES',
    text: 'The survey maps xenocrystal caverns — and something down there is moving between them, knocking crystals loose as it goes. It has not noticed the ship. Yet.',
    choices: [
      {
        label: 'Follow it quietly', detail: '+36 xenocrystal · it never knew',
        apply(state) {
          collectResources(state, { xeno: 36 }, null);
          state.cargoTotal += 36;
          return 'The Lumen shadowed the cave-thing and gathered 36 xenocrystal from its leavings.';
        },
      },
      {
        label: 'Ping it with the survey pulse', detail: '+70 credits of sensor data · it leaves, taking 20 xenocrystal',
        apply(state) {
          collectResources(state, { credits: 70 }, null);
          const p = state.system.planets.find((w) => w.id === 'obsidiana');
          p.remaining = Math.max(0, p.remaining - 20);
          return 'The pulse scattered it — but the sensor data alone sold for 70 credits back home.';
        },
      },
    ],
  },
  {
    id: 'vagabond-safe', trigger: { type: 'anomaly', id: 'vagabond' },
    title: 'SS VAGABOND — THE CAPTAIN’S SAFE',
    text: 'Beyond the fuel lines, the derelict’s safe is still sealed. The manual override will vent the whole compartment — safe for the ship, hard on the safe. The cutting torch is slower and risks the hull.',
    choices: [
      {
        label: 'Cut it open with the torch', detail: '+55 credits · −8 hull from the sparks',
        apply(state) {
          state.ship.hull = Math.max(1, state.ship.hull - 8);
          collectResources(state, { credits: 55 }, null);
          return 'Sparks everywhere, but the safe gave up 55 credits (−8 hull).';
        },
      },
      {
        label: 'Vent and sift the wreckage', detail: '+18 credits · +10 titanium, no risk',
        apply(state) {
          collectResources(state, { credits: 18, titanium: 10 }, null);
          state.cargoTotal += 10;
          return 'Venting scattered the loot, but the Lumen sifted out 18 credits and 10 titanium of plate.';
        },
      },
    ],
  },
  {
    id: 'monolith-hum', trigger: { type: 'anomaly', id: 'monolith' },
    title: 'THE SILENT MONOLITH — IT HUMS BACK',
    text: 'As the Lumen closes in, the Monolith’s hum resolves into a pattern — almost a question. The ship can answer in kind, matching the frequency with her own drive field, and see what it offers.',
    choices: [
      {
        label: 'Answer the hum', detail: '−12 fuel · +30 xenocrystal, +20 credits',
        apply(state) {
          state.ship.fuel = Math.max(0, state.ship.fuel - 12);
          collectResources(state, { xeno: 30, credits: 20 }, null);
          state.cargoTotal += 30;
          return 'The Monolith answered: xenocrystal bloomed across its face like frost (drive field cost 12 fuel).';
        },
      },
      {
        label: 'Record it and back away', detail: '+25 credits for the recording · nothing ventured',
        apply(state) {
          collectResources(state, { credits: 25 }, null);
          return 'The recording of the hum sold to three universities before the Lumen even docked: 25 credits.';
        },
      },
    ],
  },
];

export function eventForTrigger(state, type, id) {
  if (state.eventsSeen[id]) return null;
  return EVENTS.find((e) => e.trigger.type === type && e.trigger.id === id) || null;
}

export function openEvent(state, event) {
  state.ui.event = event;
  state.eventsSeen[event.trigger.id] = true;
  renderEventPanel(state);
}

export function resolveEvent(state, index) {
  const event = state.ui.event;
  if (!event) return null;
  const choice = event.choices[index];
  state.ui.event = null;
  document.getElementById('event').classList.add('hidden');
  if (!choice) return null;
  const result = choice.apply(state);
  addLog(state, result, 'find');
  const ship = state.ship;
  spawnBurst(state, ship.x, ship.y, '#ffd166', 16);
  addFloater(state, ship.x, ship.y - 30, 'DECISION LOGGED', '#ffd166');
  return result;
}

export function renderEventPanel(state) {
  const event = state.ui.event;
  if (!event) return;
  document.getElementById('event-title').textContent = event.title;
  document.getElementById('event-text').textContent = event.text;
  const box = document.getElementById('event-choices');
  box.innerHTML = '';
  event.choices.forEach((choice, i) => {
    const btn = document.createElement('button');
    btn.className = 'choice-button';
    btn.innerHTML = `<b>${i + 1} · ${choice.label}</b><span>${choice.detail}</span>`;
    btn.addEventListener('click', () => {
      if (window.__starlightEventChoice) window.__starlightEventChoice(i);
    });
    box.appendChild(btn);
  });
  document.getElementById('event').classList.remove('hidden');
}
