// The Aurelia Reach: one star, eight original worlds, drifting anomalies and
// an asteroid belt. Everything here is invented for this game.

import { range, pick } from './rng.js';

export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1600;

const WORLD_DEFS = [
  {
    id: 'meridia', name: 'Meridia', kind: 'Homeworld', color: '#6fb7ff', color2: '#2e6fb0',
    size: 34, orbitR: 130, blurb: 'Blue homeworld of the Reach. Meridian Station hangs above it, the only place to refuel.',
    yield: { titanium: 10, helium: 0, xeno: 0, water: 40 },
  },
  {
    id: 'cinderfall', name: 'Cinderfall', kind: 'Volcanic world', color: '#ff7a3c', color2: '#8a2f10',
    size: 26, orbitR: 210, blurb: 'A cracked volcanic world. Lava rivers expose veins of raw titanium under the ash.',
    yield: { titanium: 90, helium: 0, xeno: 5, water: 0 },
  },
  {
    id: 'thalassa', name: 'Thalassa', kind: 'Ocean world', color: '#2fd4c4', color2: '#0d6e68',
    size: 30, orbitR: 330, blurb: 'One endless teal ocean. Its polar caps are solid water ice, easy to cut and haul.',
    yield: { titanium: 15, helium: 0, xeno: 0, water: 110 },
  },
  {
    id: 'verdania', name: 'Verdania', kind: 'Jungle world', color: '#7ee081', color2: '#2c6b34',
    size: 28, orbitR: 450, blurb: 'A green jungle world. Xenocrystal spores glow in the canopy at night — rare and valuable.',
    yield: { titanium: 20, helium: 0, xeno: 45, water: 25 },
  },
  {
    id: 'kargath', name: 'Kargath', kind: 'Desert world', color: '#e8b25a', color2: '#8a5a1d',
    size: 24, orbitR: 570, blurb: 'Dunes of rust-red sand hide old impact craters rich in titanium and trace xenocrystal.',
    yield: { titanium: 70, helium: 0, xeno: 10, water: 5 },
  },
  {
    id: 'glacies', name: 'Glacies', kind: 'Ice world', color: '#cfe8ff', color2: '#5d84a8',
    size: 22, orbitR: 690, blurb: 'A frozen white marble. Water ice by the megaton, and helium trapped in its thin air.',
    yield: { titanium: 5, helium: 30, xeno: 0, water: 120 },
  },
  {
    id: 'zephyria', name: 'Zephyria', kind: 'Gas giant', color: '#c9a7ff', color2: '#6a4fa8',
    size: 44, orbitR: 830, blurb: 'A banded violet giant. Scoop helium-3 from its upper clouds — mind the storms.',
    yield: { titanium: 0, helium: 130, xeno: 0, water: 0 }, ring: true,
  },
  {
    id: 'obsidiana', name: 'Obsidiana', kind: 'Dark world', color: '#8d8fa8', color2: '#2c2d3d',
    size: 20, orbitR: 960, blurb: 'A lightless rock at the edge of the Reach. Xenocrystal grows in its deep caves.',
    yield: { titanium: 25, helium: 0, xeno: 80, water: 0 },
  },
];

const ANOMALY_DEFS = [
  {
    id: 'vagabond', name: 'Derelict SS Vagabond', kind: 'derelict',
    blurb: 'A drifting survey ship, crew long gone. Its tanks still hold fuel — and its safe holds credits.',
    reward: { fuel: 35, credits: 60 },
  },
  {
    id: 'ilya', name: 'Comet Ilya', kind: 'comet',
    blurb: 'A bright comet shedding glittering ice. Harvest its tail for pure water ice.',
    reward: { water: 60 },
  },
  {
    id: 'monolith', name: 'The Silent Monolith', kind: 'monolith',
    blurb: 'A black slab older than the Reach, humming at a frequency no instrument can name. It answers with xenocrystal.',
    reward: { xeno: 40, credits: 40 },
  },
  {
    id: 'veil', name: 'The Aurora Veil', kind: 'veil',
    blurb: 'A pocket of charged starlight that crawls over the hull and seals every micro-fracture it finds.',
    reward: { hull: 25 },
  },
];

export function buildSystem(rng) {
  const star = { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, radius: 64 };
  const planets = WORLD_DEFS.map((def, i) => {
    const angle = rng() * Math.PI * 2;
    const speed = (0.02 + rng() * 0.02) * (rng() < 0.5 ? 1 : -1);
    return {
      ...def,
      angle,
      speed,
      x: star.x + Math.cos(angle) * def.orbitR,
      y: star.y + Math.sin(angle) * def.orbitR * 0.72,
      surveyed: false,
      remaining: def.yield.titanium + def.yield.helium + def.yield.xeno + def.yield.water,
      moons: def.size >= 28 ? Math.floor(rng() * 2) + 1 : 0,
      moonAngle: rng() * Math.PI * 2,
    };
  });

  const anomalies = ANOMALY_DEFS.map((def) => {
    let x = 0;
    let y = 0;
    for (let attempt = 0; attempt < 16; attempt++) {
      const angle = rng() * Math.PI * 2;
      const radius = range(rng, 300, 1000);
      x = star.x + Math.cos(angle) * radius;
      y = star.y + Math.sin(angle) * radius * 0.7;
      // Keep the anomaly and its label clear of the planets and of the two
      // DOM panels (mission on the left, log on the right).
      const sx = 40 + x * 0.5;
      const sy = y * 0.5;
      const clearPanels = sx >= 380 && sx <= 840 && sy >= 70;
      const clear = planets.every((p) => Math.hypot(p.x - x, p.y - y) > 200);
      if (clear && clearPanels) break;
    }
    return {
      ...def,
      x,
      y,
      found: false,
      pulse: rng() * Math.PI * 2,
    };
  });

  // Anomalies also keep clear of each other, so their labels never collide
  // on the chart: a too-close one is walked outward along its own ray.
  for (let i = 1; i < anomalies.length; i++) {
    for (let j = 0; j < i; j++) {
      const a = anomalies[i];
      const b = anomalies[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 280) {
        const ang = Math.atan2(a.y - star.y, a.x - star.x) + 0.85;
        a.x = star.x + Math.cos(ang) * 760;
        a.y = star.y + Math.sin(ang) * 760 * 0.7;
      }
    }
  }

  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = range(rng, 380, 520);
    asteroids.push({
      x: star.x + Math.cos(angle) * radius,
      y: star.y + Math.sin(angle) * radius * 0.72,
      r: range(rng, 5, 13),
      vx: range(rng, -6, 6),
      vy: range(rng, -6, 6),
      spin: range(rng, -0.02, 0.02),
      rot: rng() * Math.PI * 2,
    });
  }

  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      r: range(rng, 0.5, 1.8),
      tw: rng() * Math.PI * 2,
      warm: rng() < 0.25,
    });
  }

  const nebulae = [];
  const nebulaColors = ['58, 90, 180', '120, 60, 160', '30, 140, 140', '170, 80, 60'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      r: range(rng, 220, 420),
      color: pick(rng, nebulaColors),
    });
  }

  const station = {
    x: planets[0].x + 90,
    y: planets[0].y - 60,
    radius: 16,
  };

  return { star, planets, anomalies, asteroids, stars, nebulae, station };
}

export function updateSystem(system, dt) {
  for (const p of system.planets) {
    p.angle += p.speed * dt;
    p.x = system.star.x + Math.cos(p.angle) * p.orbitR;
    p.y = system.star.y + Math.sin(p.angle) * p.orbitR * 0.72;
    p.moonAngle += dt * 0.6;
  }
  for (const a of system.anomalies) a.pulse += dt * 2;
  for (const rock of system.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    if (rock.x < 40 || rock.x > WORLD_WIDTH - 40) rock.vx *= -1;
    if (rock.y < 40 || rock.y > WORLD_HEIGHT - 40) rock.vy *= -1;
  }
}
