// Screenshot presets: deterministic states for ?shot=cover|flight|survey|
// event, so the submitted screenshots are real renders of the game's own
// code showing the ship, the worlds, the resource figures and the log.
// cover rides the full chart; the others ride the follow camera up close.

import { addLog, addFloater } from './state.js';
import { chartCamera, FOLLOW_ZOOM } from './camera.js';

// Freeze the follow camera so a world point lands on an exact screen
// point — the framing keeps clear of the DOM panels at the stage edges.
function frameOn(state, wx, wy, screenX, screenY) {
  state.camera = {
    mode: 'follow',
    zoom: FOLLOW_ZOOM,
    x: wx - (screenX - 640) / FOLLOW_ZOOM,
    y: wy - (screenY - 400) / FOLLOW_ZOOM,
  };
}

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
  for (let i = 0; i < 16; i++) {
    state.particles.push({
      x: x - Math.cos(angle) * (16 + i * 6),
      y: y - Math.sin(angle) * (16 + i * 6) + (i % 3 - 1) * 4,
      vx: -Math.cos(angle) * 60,
      vy: -Math.sin(angle) * 60,
      life: 0.45, maxLife: 0.55, size: 3.6,
      color: i % 3 === 0 ? '#57d7f2' : '#ffb347',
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
    state.camera = chartCamera();
    addFloater(state, state.system.anomalies.find((a) => a.id === 'ilya').x,
      state.system.anomalies.find((a) => a.id === 'ilya').y - 74, '+60 WATER ICE', '#9fe8ff');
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
    const zeph = byId('zephyria');
    // Ride in close on the ringed giant: the Lumen small against its bands,
    // framed in the clear corridor between the two DOM panels.
    const sx = zeph.x - 210;
    const sy = zeph.y + 150;
    const angle = Math.atan2(zeph.y - sy, zeph.x - sx);
    placeShipNear(state, sx, sy, angle);
    state.autopilot = { x: zeph.x, y: zeph.y, radius: zeph.size, name: zeph.name };
    frameOn(state, zeph.x, zeph.y, 770, 250);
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
    const sx = verdania.x + 120;
    const sy = verdania.y + 185;
    const angle = Math.atan2(verdania.y - sy, verdania.x - sx);
    placeShipNear(state, sx, sy, angle);
    state.ship.thrusting = false;
    state.harvest = { active: true, target: verdania };
    frameOn(state, verdania.x, verdania.y, 395, 290);
    addFloater(state, verdania.x, verdania.y - verdania.size - 18, '+12 XENOCRYSTAL', '#baffc9');
    addLog(state, 'Surveyed Verdania (Jungle world) — xenocrystal spores in the canopy.', 'find');
    addLog(state, 'Surveyed Thalassa — polar ice, 110 units of water.', 'find');
    addLog(state, 'Harvesting Verdania… xenocrystal +12 and counting.', 'good');
    addLog(state, 'Fuel at 55 — plan the hop to Kargath next.', 'info');
    return { openSurvey: verdania };
  }

  if (shot === 'event') {
    state.sol = 7;
    state.solClock = 1110;
    setSurveyed(state, 'meridia', 10);
    setSurveyed(state, 'cinderfall', 0);
    setSurveyed(state, 'thalassa', 40);
    setSurveyed(state, 'verdania', 20);
    setSurveyed(state, 'kargath', 35);
    state.resources = { titanium: 260, helium: 30, xeno: 52, water: 170, credits: 310 };
    state.cargoTotal = 512;
    state.ship.fuel = 58;
    state.ship.hull = 84;
    const monolith = state.system.anomalies.find((a) => a.id === 'monolith');
    monolith.found = true;
    const sx = monolith.x + 107;
    const sy = monolith.y + 227;
    const angle = Math.atan2(monolith.y - sy, monolith.x - sx);
    placeShipNear(state, sx, sy, angle);
    state.ship.thrusting = false;
    frameOn(state, monolith.x, monolith.y, 400, 300);
    addLog(state, 'Surveyed Kargath (Desert world) — titanium in the old craters.', 'find');
    addLog(state, 'Anomaly found — The Silent Monolith. It is humming at the ship.', 'find');
    addLog(state, 'Decision required, Captain — the Monolith is waiting for an answer.', 'bad');
    return { showEvent: 'monolith-hum' };
  }

  if (shot === 'codex') {
    state.sol = 6;
    state.solClock = 700;
    setSurveyed(state, 'meridia', 10);
    setSurveyed(state, 'cinderfall', 0);
    setSurveyed(state, 'thalassa', 40);
    setSurveyed(state, 'verdania', 55);
    state.system.anomalies.find((a) => a.id === 'ilya').found = true;
    state.resources = { titanium: 210, helium: 30, xeno: 40, water: 150, credits: 260 };
    state.cargoTotal = 430;
    state.camera = chartCamera();
    return { openCodex: true };
  }

  if (shot === 'station') {
    state.sol = 6;
    state.solClock = 800;
    setSurveyed(state, 'meridia', 10);
    setSurveyed(state, 'cinderfall', 0);
    setSurveyed(state, 'thalassa', 40);
    state.resources = { titanium: 145, helium: 30, xeno: 40, water: 150, credits: 235 };
    state.cargoTotal = 365;
    state.upgradeLevels = { tanks: 1 };
    state.ship.fuelCap = 150;
    state.ship.fuel = 150;
    state.ship.x = state.system.station.x + 30;
    state.ship.y = state.system.station.y + 24;
    state.ship.thrusting = false;
    state.docked = true;
    frameOn(state, state.system.station.x, state.system.station.y, 640, 330);
    addLog(state, 'Docked at Meridian Station — tanks full, hull patched. Press B to refit.', 'good');
    addLog(state, 'Refit installed at Meridian Station: Extended Tanks Mk 2.', 'good');
    return { openStation: true };
  }

  return {};
}
