// Screenshot presets: deterministic states for ?shot=cover|flight|survey|
// complete, so the submitted screenshots are real renders of the game's own
// code showing the ship, a world, the resource figures and the log.

import { addLog } from './state.js';

function setSurveyed(state, id, remaining) {
  const planet = state.system.planets.find((p) => p.id === id);
  planet.surveyed = true;
  planet.remaining = remaining;
  state.surveyedCount += 1;
}

function placeShipNear(state, x, y, angle) {
  state.ship.x = x;
  state.ship.y = y;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = angle;
  state.ship.thrusting = true;
  for (let i = 0; i < 14; i++) {
    state.particles.push({
      x: x - Math.cos(angle) * (16 + i * 7),
      y: y - Math.sin(angle) * (16 + i * 7) + (i % 3 - 1) * 5,
      vx: -Math.cos(angle) * 60,
      vy: -Math.sin(angle) * 60,
      life: 0.4, maxLife: 0.5, size: 3,
    });
  }
}

export function applyShotPreset(state, shot) {
  state.started = true;
  state.paused = true;
  const planets = state.system.planets;
  const byId = (id) => planets.find((p) => p.id === id);

  if (shot === 'cover') {
    state.sol = 3;
    state.solClock = 1240;
    setSurveyed(state, 'meridia', 30);
    setSurveyed(state, 'cinderfall', 40);
    state.system.anomalies.find((a) => a.id === 'ilya').found = true;
    state.resources = { titanium: 84, helium: 0, xeno: 5, water: 46, credits: 120 };
    state.cargoTotal = 135;
    state.ship.fuel = 62;
    const thalassa = byId('thalassa');
    const verdania = byId('verdania');
    const angle = Math.atan2(thalassa.y - (thalassa.y + 190), thalassa.x - (thalassa.x + 210));
    placeShipNear(state, thalassa.x + 210, thalassa.y + 190, angle);
    state.autopilot = { x: verdania.x, y: verdania.y, radius: verdania.size, name: verdania.name };
    state.scan = { active: true, target: thalassa, progress: 0.55 };
    addLog(state, 'SS Lumen launched from Meridian Station.', 'info');
    addLog(state, 'Surveyed Meridia (Homeworld) — water ice in the polar caps.', 'find');
    addLog(state, 'Surveyed Cinderfall (Volcanic world) — titanium veins under the ash.', 'find');
    addLog(state, 'Anomaly found — Comet Ilya. Harvested +60 water ice.', 'good');
    addLog(state, 'Scanning Thalassa… hold steady, stay in range.', 'info');
    return {};
  }

  if (shot === 'flight') {
    state.sol = 5;
    state.solClock = 480;
    setSurveyed(state, 'meridia', 20);
    setSurveyed(state, 'cinderfall', 15);
    setSurveyed(state, 'thalassa', 60);
    state.resources = { titanium: 150, helium: 30, xeno: 18, water: 120, credits: 210 };
    state.cargoTotal = 318;
    state.ship.fuel = 48;
    state.ship.hull = 91;
    const cinder = byId('cinderfall');
    const zeph = byId('zephyria');
    const mx = (cinder.x + zeph.x) / 2;
    const my = (cinder.y + zeph.y) / 2;
    const angle = Math.atan2(zeph.y - my, zeph.x - mx);
    placeShipNear(state, mx, my, angle);
    state.autopilot = { x: zeph.x, y: zeph.y, radius: zeph.size, name: zeph.name };
    addLog(state, 'SS Lumen launched from Meridian Station.', 'info');
    addLog(state, 'Surveyed Cinderfall — titanium veins under the ash.', 'find');
    addLog(state, 'Surveyed Thalassa — polar ice, 110 units of water.', 'find');
    addLog(state, 'Hull strike! An asteroid clipped the SS Lumen (−9 hull).', 'bad');
    addLog(state, 'Autopilot set — Zephyria. Scoop helium-3 from the clouds.', 'info');
    return {};
  }

  if (shot === 'survey') {
    state.sol = 6;
    state.solClock = 900;
    setSurveyed(state, 'meridia', 10);
    setSurveyed(state, 'cinderfall', 0);
    setSurveyed(state, 'thalassa', 40);
    setSurveyed(state, 'verdania', 55);
    state.resources = { titanium: 210, helium: 30, xeno: 40, water: 150, credits: 260 };
    state.cargoTotal = 430;
    state.ship.fuel = 55;
    const verdania = byId('verdania');
    const angle = Math.atan2(verdania.y - (verdania.y + 80), verdania.x - (verdania.x + 70));
    placeShipNear(state, verdania.x + 70, verdania.y + 80, angle);
    state.ship.thrusting = false;
    state.harvest = { active: true, target: verdania };
    addLog(state, 'Surveyed Verdania (Jungle world) — xenocrystal spores in the canopy.', 'find');
    addLog(state, 'Surveyed Thalassa — polar ice, 110 units of water.', 'find');
    addLog(state, 'Harvesting Verdania… xenocrystal +12 and counting.', 'good');
    addLog(state, 'Fuel at 55 — plan the hop to Kargath next.', 'info');
    return { openSurvey: verdania };
  }

  if (shot === 'complete') {
    state.sol = 9;
    state.solClock = 1500;
    for (const p of planets) {
      p.surveyed = true;
      p.remaining = 0;
    }
    state.surveyedCount = planets.length;
    state.system.anomalies.forEach((a) => { a.found = true; });
    state.resources = { titanium: 320, helium: 190, xeno: 130, water: 240, credits: 480 };
    state.cargoTotal = 880;
    state.ship.fuel = 100;
    state.ship.hull = 100;
    state.ship.x = state.system.station.x + 40;
    state.ship.y = state.system.station.y + 30;
    state.ship.angle = Math.PI;
    state.ship.thrusting = false;
    state.docked = true;
    state.complete = true;
    addLog(state, 'Surveyed Obsidiana — xenocrystal in the deep caves. That is all eight.', 'find');
    addLog(state, 'Anomaly found — The Silent Monolith. It answered with xenocrystal.', 'find');
    addLog(state, 'Cargo hold full: 880 units. Heading home.', 'good');
    addLog(state, 'Docked at Meridian Station — tanks full, hull patched.', 'good');
    return { showEnd: true };
  }

  return {};
}
