// All canvas drawing: the starfield and nebulae, Aurelia, orbits, the eight
// worlds with their own surface art, the station, anomalies, the SS Lumen
// and its exhaust, plus the minimap. The camera (camera.js) decides what
// fills the frame: up close the worlds loom large; the chart view frames
// the whole Reach at once.

import { WORLD_WIDTH, WORLD_HEIGHT } from './world.js';
import { distance, makeRng, hashString } from './rng.js';
import { view, worldToScreen, VIEW_W, VIEW_H } from './camera.js';

export function drawWorld(ctx, state) {
  const v = view(state);
  drawBackground(ctx, state, v);
  drawOrbits(ctx, state, v);
  drawStar(ctx, state, v);
  drawAsteroids(ctx, state, v);
  drawAnomalies(ctx, state, v);
  drawStation(ctx, state, v);
  drawPlanets(ctx, state, v);
  drawParticles(ctx, state, v);
  drawShip(ctx, state, v);
  drawAutopilot(ctx, state, v);
  drawFloaters(ctx, state, v);
  if (!v.chart) drawMinimap(ctx, state);
  if (v.chart) drawChartTag(ctx);
}

// ---------- background ----------

function drawBackground(ctx, state, v) {
  const { system } = state;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#060a1c');
  g.addColorStop(0.55, '#03040c');
  g.addColorStop(1, '#0c0722');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Nebulae: three overlapping veils per cloud so the colour has depth.
  system.nebulae.forEach((n, i) => {
    const drift = [
      [0, 0, 1], [0.35, -0.2, 0.62], [-0.3, 0.28, 0.45],
    ];
    for (const [ox, oy, os] of drift) {
      const [x, y] = worldToScreen(state, n.x + ox * n.r, n.y + oy * n.r);
      const r = n.r * os * v.zoom;
      if (x + r < 0 || x - r > VIEW_W || y + r < 0 || y - r > VIEW_H) continue;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, `rgba(${n.color}, 0.16)`);
      rg.addColorStop(0.6, `rgba(${n.color}, 0.07)`);
      rg.addColorStop(1, `rgba(${n.color}, 0)`);
      ctx.fillStyle = rg;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    void i;
  });

  // Two star layers; the brighter layer parallaxes a little against the
  // camera so flying feels like moving through depth.
  for (const s of system.stars) {
    const depth = s.r > 1.4 ? 0.82 : 0.94;
    const px = VIEW_W / 2 + (s.x - v.cx * depth) * v.zoom;
    const py = VIEW_H / 2 + (s.y - v.cy * depth) * v.zoom;
    if (px < -4 || px > VIEW_W + 4 || py < -4 || py > VIEW_H + 4) continue;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 1.4 + s.tw));
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.warm ? '#ffe9c4' : '#cfe4ff';
    ctx.beginPath();
    ctx.arc(px, py, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (s.r > 1.55) {
      ctx.globalAlpha = tw * 0.5;
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px - 5, py);
      ctx.lineTo(px + 5, py);
      ctx.moveTo(px, py - 5);
      ctx.lineTo(px, py + 5);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawOrbits(ctx, state, v) {
  const { system } = state;
  const [x, y] = worldToScreen(state, system.star.x, system.star.y);
  for (const p of system.planets) {
    ctx.strokeStyle = p.surveyed ? 'rgba(126, 224, 129, 0.20)' : 'rgba(120, 170, 230, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y, p.orbitR * v.zoom, p.orbitR * v.zoom * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ---------- the star ----------

function drawStar(ctx, state, v) {
  const star = state.system.star;
  const [x, y] = worldToScreen(state, star.x, star.y);
  const r = star.radius * v.zoom;
  const now = state.time;
  const pulse = 1 + 0.03 * Math.sin(now * 2);

  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.5)');
  glow.addColorStop(0.4, 'rgba(255, 160, 60, 0.16)');
  glow.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);

  // Slow corona rays.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(now * 0.05);
  ctx.strokeStyle = 'rgba(255, 190, 90, 0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(r * 1.05, 0);
    ctx.lineTo(r * (1.5 + 0.25 * Math.sin(now * 1.3 + i * 1.7)), 0);
    ctx.stroke();
  }
  ctx.restore();

  const core = ctx.createRadialGradient(x, y, 0, x, y, r * pulse);
  core.addColorStop(0, '#fff6d8');
  core.addColorStop(0.6, '#ffd166');
  core.addColorStop(1, '#ff8c2e');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.fill();

  label(ctx, 'AURELIA', x - r - 12, y + 4, '#ffe9a8', 'right');
}

// ---------- small helpers ----------

function label(ctx, text, x, y, color, align) {
  ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = align || 'center';
  const w = ctx.measureText(text).width;
  const left = (align === 'right' ? x - w : align === 'left' ? x : x - w / 2) - 5;
  ctx.fillStyle = 'rgba(3, 8, 18, 0.55)';
  ctx.fillRect(left, y - 10, w + 10, 15);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 2);
}

function directionToStar(state, p) {
  return Math.atan2(state.system.star.y - p.y, state.system.star.x - p.x);
}

// ---------- asteroids ----------

function drawAsteroids(ctx, state, v) {
  for (const rock of state.system.asteroids) {
    const [x, y] = worldToScreen(state, rock.x, rock.y);
    const r = rock.r * v.zoom;
    if (x + r < 0 || x - r > VIEW_W || y + r < 0 || y - r > VIEW_H) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.rot);
    ctx.beginPath();
    ctx.moveTo(-r, -r * 0.5);
    ctx.lineTo(0, -r);
    ctx.lineTo(r, -r * 0.3);
    ctx.lineTo(r * 0.7, r * 0.8);
    ctx.lineTo(-r * 0.6, r * 0.6);
    ctx.closePath();
    ctx.fillStyle = '#83859c';
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 22, 34, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, -r * 0.3);
    ctx.lineTo(r * 0.7, r * 0.8);
    ctx.lineTo(-r * 0.1, r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 32, 46, 0.6)';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.1, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ---------- anomalies ----------

function drawAnomalies(ctx, state, v) {
  const now = state.time;
  for (const a of state.system.anomalies) {
    const [x, y] = worldToScreen(state, a.x, a.y);
    const pulse = 0.5 + 0.5 * Math.sin(a.pulse);
    const s = v.zoom;

    if (a.kind === 'derelict') drawDerelict(ctx, x, y, s, now);
    else if (a.kind === 'comet') drawComet(ctx, x, y, s, now);
    else if (a.kind === 'veil') drawVeil(ctx, x, y, s, now);
    else drawMonolith(ctx, x, y, s, now);

    ctx.strokeStyle = a.found ? 'rgba(126, 224, 129, 0.8)' : `rgba(255, 209, 102, ${0.35 + 0.45 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(x, y, (26 + pulse * 4) * Math.max(0.7, s), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const labelX = Math.max(100, Math.min(VIEW_W - 100, x));
    label(ctx, a.found ? '✓ ' + a.name.toUpperCase() : '? ' + a.name.toUpperCase(),
      labelX, Math.max(16, y - 40 * Math.max(0.7, s)), a.found ? '#7ee081' : '#ffd166');
  }
}

function drawDerelict(ctx, x, y, s, now) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#aeb9cc';
  ctx.fillRect(-16 * s, -4 * s, 32 * s, 8 * s);
  ctx.fillStyle = '#7e8aa0';
  ctx.fillRect(4 * s, -8 * s, 9 * s, 16 * s);
  ctx.fillRect(-24 * s, 6 * s, 12 * s, 3 * s);
  ctx.fillStyle = '#37c8e8';
  ctx.fillRect(-12 * s, -2 * s, 4 * s, 4 * s);
  ctx.fillRect(-4 * s, -2 * s, 4 * s, 4 * s);
  ctx.restore();
  // A dying beacon blinks red.
  if (Math.sin(now * 2.4) > 0.2) {
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath();
    ctx.arc(x + 10 * s, y - 10 * s, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(174, 185, 204, 0.6)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x + Math.sin(i * 2.3) * 22 * s, y + Math.cos(i * 1.9) * 14 * s, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawComet(ctx, x, y, s, now) {
  // Dust tail (broad, amber) and ion tail (straight, blue).
  const dust = ctx.createLinearGradient(x, y, x - 90 * s, y + 44 * s);
  dust.addColorStop(0, 'rgba(255, 205, 130, 0.55)');
  dust.addColorStop(1, 'rgba(255, 205, 130, 0)');
  ctx.strokeStyle = dust;
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 46 * s, y + 6 * s, x - 90 * s, y + 44 * s);
  ctx.stroke();
  const ion = ctx.createLinearGradient(x, y, x - 110 * s, y - 12 * s);
  ion.addColorStop(0, 'rgba(120, 230, 255, 0.8)');
  ion.addColorStop(1, 'rgba(120, 230, 255, 0)');
  ctx.strokeStyle = ion;
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 110 * s, y - 12 * s);
  ctx.stroke();
  const head = ctx.createRadialGradient(x, y, 0, x, y, 12 * s);
  head.addColorStop(0, 'rgba(230, 250, 255, 0.95)');
  head.addColorStop(0.5, 'rgba(160, 225, 255, 0.45)');
  head.addColorStop(1, 'rgba(160, 225, 255, 0)');
  ctx.fillStyle = head;
  ctx.fillRect(x - 12 * s, y - 12 * s, 24 * s, 24 * s);
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.arc(x, y, 3.6 * s, 0, Math.PI * 2);
  ctx.fill();
  void now;
}

function drawMonolith(ctx, x, y, s, now) {
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 30 * s);
  glow.addColorStop(0, 'rgba(179, 136, 255, 0.30)');
  glow.addColorStop(1, 'rgba(179, 136, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-30 * s, -30 * s, 60 * s, 60 * s);
  ctx.fillStyle = '#120a20';
  ctx.strokeStyle = '#b388ff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.rect(-7 * s, -19 * s, 14 * s, 38 * s);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230, 210, 255, 0.85)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -13 * s);
  ctx.lineTo(0, 13 * s);
  ctx.stroke();
  ctx.restore();
  // One spark endlessly orbits the slab.
  const oa = now * 0.9;
  ctx.fillStyle = '#e6d2ff';
  ctx.beginPath();
  ctx.arc(x + Math.cos(oa) * 20 * s, y + Math.sin(oa) * 9 * s, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawVeil(ctx, x, y, s, now) {
  const ribbons = [
    ['rgba(110, 255, 190, 0.35)', 0],
    ['rgba(140, 200, 255, 0.28)', 1.6],
    ['rgba(200, 150, 255, 0.24)', 3.1],
  ];
  for (const [color, phase] of ribbons) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const px = x + (t - 0.5) * 84 * s;
      const py = y + Math.sin(t * 5 + now * 0.8 + phase) * 10 * s + (phase - 1.6) * 6 * s;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

// ---------- the station ----------

function drawStation(ctx, state, v) {
  const station = state.system.station;
  const [x, y] = worldToScreen(state, station.x, station.y);
  const now = state.time;
  const r = Math.max(11, station.radius * v.zoom);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(now * 0.35);
  ctx.strokeStyle = '#7ee081';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r, 0);
    ctx.stroke();
    // Solar wing on each spoke.
    ctx.fillStyle = 'rgba(70, 130, 220, 0.85)';
    ctx.fillRect(r * 0.45, -3, r * 0.5, 6);
  }
  ctx.restore();
  ctx.fillStyle = '#d8ffe0';
  ctx.beginPath();
  ctx.arc(x, y, 3.6, 0, Math.PI * 2);
  ctx.fill();
  if (Math.sin(now * 3) > 0.4) {
    ctx.fillStyle = '#7ee081';
    ctx.beginPath();
    ctx.arc(x, y - r - 3, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (v.chart) {
    label(ctx, 'MERIDIAN STATION', x, y + r + 17, '#7ee081');
  } else {
    label(ctx, 'MERIDIAN STATION', x + r + 26, y + 4, '#7ee081', 'left');
  }
  if (state.docked) label(ctx, 'DOCKED — B: REFIT · FUEL & HULL RESTORED', x, y + r + 18, '#d8ffe0');
}

// ---------- planets ----------

function drawPlanets(ctx, state, v) {
  const { system, ship } = state;
  for (const p of system.planets) {
    const [x, y] = worldToScreen(state, p.x, p.y);
    const r = p.size * v.zoom;
    if (x + r * 2.4 < 0 || x - r * 2.4 > VIEW_W || y + r * 2.4 < 0 || y - r * 2.4 > VIEW_H) continue;
    const starAng = directionToStar(state, p);

    if (p.ring) drawRingBack(ctx, x, y, r);
    drawPlanetBody(ctx, state, p, x, y, r, starAng);
    if (p.ring) drawRingFront(ctx, x, y, r);

    // Moons.
    for (let m = 0; m < p.moons; m++) {
      const ma = p.moonAngle + (m * Math.PI * 2) / Math.max(1, p.moons);
      const mx = x + Math.cos(ma) * (r + 10);
      const my = y + Math.sin(ma) * (r + 10) * 0.8;
      ctx.fillStyle = '#c9d4e2';
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(1.8, 2.6 * v.zoom), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(10, 14, 26, 0.4)';
      ctx.beginPath();
      ctx.arc(mx + 1, my + 1, Math.max(1.4, 2 * v.zoom), 0, Math.PI * 2);
      ctx.fill();
    }

    label(ctx, p.name.toUpperCase(), x, y - r - 10, '#eaf2fb');
    ctx.font = '11px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    if (p.surveyed) {
      ctx.fillStyle = '#7ee081';
      ctx.fillText('✓ SURVEYED', x, y + r + 16);
    } else {
      const d = distance(ship.x, ship.y, p.x, p.y) - p.size;
      if (d < 260 * state.mods.scanRangeMul) {
        ctx.fillStyle = '#ffd166';
        ctx.fillText('PRESS E — SCAN', x, y + r + 16);
      } else {
        ctx.fillStyle = '#7fa3c7';
        ctx.fillText(p.kind.toUpperCase(), x, y + r + 16);
      }
    }
  }
}

function drawRingBack(ctx, x, y, r) {
  ctx.strokeStyle = 'rgba(201, 167, 255, 0.35)';
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.9, r * 0.55, -0.4, Math.PI, Math.PI * 2);
  ctx.stroke();
}

function drawRingFront(ctx, x, y, r) {
  ctx.strokeStyle = 'rgba(216, 190, 255, 0.8)';
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.9, r * 0.55, -0.4, 0, Math.PI);
  ctx.stroke();
}

function drawPlanetBody(ctx, state, p, x, y, r, starAng) {
  // Atmosphere halo.
  const halo = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 1.55);
  halo.addColorStop(0, hexToRgba(p.color, 0.28));
  halo.addColorStop(1, hexToRgba(p.color, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 1.55, y - r * 1.55, r * 3.1, r * 3.1);

  // Lit body: the light falls from Aurelia's side.
  const lx = x + Math.cos(starAng) * r * 0.45;
  const ly = y + Math.sin(starAng) * r * 0.45;
  const g = ctx.createRadialGradient(lx, ly, r * 0.1, x, y, r * 1.25);
  g.addColorStop(0, p.color);
  g.addColorStop(0.75, p.color2);
  g.addColorStop(1, shade(p.color2, 0.55));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Surface features, clipped to the disc and seeded by the world's id so
  // they never swim between frames.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(x, y);
  const frng = makeRng(hashString(p.id));
  drawSurfaceFeatures(ctx, p, r, frng, state.time);
  // Terminator: night falls away from the star.
  const term = ctx.createLinearGradient(
    Math.cos(starAng) * r * 0.4, Math.sin(starAng) * r * 0.4,
    -Math.cos(starAng) * r, -Math.sin(starAng) * r);
  term.addColorStop(0, 'rgba(2, 4, 12, 0)');
  term.addColorStop(0.65, 'rgba(2, 4, 12, 0.18)');
  term.addColorStop(1, 'rgba(2, 4, 12, 0.62)');
  ctx.fillStyle = term;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();

  // Rim light on the star side.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, r - 0.7, starAng - 1.15, starAng + 1.15);
  ctx.stroke();
}

function drawSurfaceFeatures(ctx, p, r, frng, now) {
  const blob = (bx, by, br, color, alpha) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(bx, by, br, br * (0.55 + frng() * 0.4), frng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  const crack = (color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    let px = (frng() - 0.5) * r * 1.4;
    let py = (frng() - 0.5) * r * 1.4;
    ctx.moveTo(px, py);
    for (let i = 0; i < 4; i++) {
      px += (frng() - 0.5) * r * 0.7;
      py += (frng() - 0.5) * r * 0.7;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  };

  switch (p.id) {
    case 'meridia': // homeworld: continents and cloud streaks
      for (let i = 0; i < 5; i++) blob((frng() - 0.5) * r * 1.3, (frng() - 0.5) * r * 1.3, r * (0.2 + frng() * 0.22), '#3f9e63', 0.75);
      for (let i = 0; i < 3; i++) blob((frng() - 0.5) * r * 1.2, (frng() - 0.5) * r * 1.2, r * 0.14, '#c9a86a', 0.6);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-r, -r * 0.98, r * 2, r * 0.16);
      for (let i = 0; i < 4; i++) blob((frng() - 0.5) * r * 1.5, (frng() - 0.5) * r * 1.4, r * (0.16 + frng() * 0.14), '#ffffff', 0.32);
      break;
    case 'cinderfall': // volcanic: ash fields and glowing lava cracks
      for (let i = 0; i < 4; i++) blob((frng() - 0.5) * r * 1.4, (frng() - 0.5) * r * 1.4, r * (0.2 + frng() * 0.2), '#3d3d46', 0.55);
      ctx.save();
      ctx.shadowColor = '#ff7a3c';
      ctx.shadowBlur = 6;
      for (let i = 0; i < 5; i++) crack('#ffb347', Math.max(1.1, r * 0.05));
      ctx.restore();
      for (let i = 0; i < 6; i++) blob((frng() - 0.5) * r * 1.6, (frng() - 0.5) * r * 1.6, r * 0.05, '#ffd166', 0.8);
      break;
    case 'thalassa': // ocean: swirls and polar caps
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = 'rgba(190, 245, 255, 0.35)';
        ctx.lineWidth = Math.max(1.2, r * 0.06);
        ctx.beginPath();
        ctx.arc((frng() - 0.5) * r, (frng() - 0.5) * r, r * (0.25 + frng() * 0.35), frng() * 3, frng() * 3 + 2.2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(240, 250, 255, 0.9)';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.92, r * 0.55, r * 0.18, 0, 0, Math.PI * 2);
      ctx.ellipse(0, r * 0.94, r * 0.45, r * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'verdania': // jungle: dark canopy blobs, glowing spores
      for (let i = 0; i < 7; i++) blob((frng() - 0.5) * r * 1.5, (frng() - 0.5) * r * 1.5, r * (0.16 + frng() * 0.2), p.color2, 0.7);
      for (let i = 0; i < 8; i++) {
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(now * 1.8 + i * 1.3));
        blob((frng() - 0.5) * r * 1.6, (frng() - 0.5) * r * 1.6, r * 0.045, '#baffc9', 0.35 + 0.5 * tw);
      }
      break;
    case 'kargath': // desert: dune bands and craters
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = 'rgba(120, 70, 25, 0.4)';
        ctx.lineWidth = Math.max(1.4, r * 0.09);
        ctx.beginPath();
        const yy = -r * 0.6 + i * r * 0.4;
        ctx.moveTo(-r, yy);
        ctx.quadraticCurveTo(0, yy + r * 0.16, r, yy);
        ctx.stroke();
      }
      for (let i = 0; i < 2; i++) {
        const cx = (frng() - 0.5) * r * 1.1;
        const cy = (frng() - 0.5) * r * 1.1;
        ctx.fillStyle = 'rgba(90, 52, 16, 0.55)';
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 225, 160, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.16, Math.PI * 0.9, Math.PI * 1.7);
        ctx.stroke();
      }
      break;
    case 'glacies': // ice: cracks and sparkle
      for (let i = 0; i < 5; i++) crack('rgba(140, 190, 235, 0.65)', 1.1);
      for (let i = 0; i < 6; i++) {
        const sx = (frng() - 0.5) * r * 1.5;
        const sy = (frng() - 0.5) * r * 1.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - 3, sy);
        ctx.lineTo(sx + 3, sy);
        ctx.moveTo(sx, sy - 3);
        ctx.lineTo(sx, sy + 3);
        ctx.stroke();
      }
      break;
    case 'zephyria': // gas giant: bands and the great storm
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(106, 79, 168, 0.55)' : 'rgba(230, 215, 255, 0.30)';
        const yy = -r + (i * r * 2) / 6;
        ctx.fillRect(-r, yy + Math.sin(i * 2.1) * r * 0.03, r * 2, r / 6);
      }
      ctx.fillStyle = '#ff9d76';
      ctx.beginPath();
      ctx.ellipse(r * 0.25, r * 0.3, r * 0.26, r * 0.15, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 220, 200, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(r * 0.25, r * 0.3, r * 0.32, r * 0.2, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'obsidiana': // dark world: crystal glints in the black
      for (let i = 0; i < 6; i++) {
        const gx = (frng() - 0.5) * r * 1.5;
        const gy = (frng() - 0.5) * r * 1.5;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(now * 1.2 + i * 2.1));
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = `rgba(201, 167, 255, ${0.35 + 0.55 * tw})`;
        const d = r * 0.07;
        ctx.fillRect(-d, -d, d * 2, d * 2);
        ctx.restore();
      }
      break;
    default:
      break;
  }
}

function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return `rgb(${r}, ${g}, ${b})`;
}

// ---------- particles, ship, readouts ----------

function drawParticles(ctx, state, v) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of state.particles) {
    const [x, y] = worldToScreen(state, p.x, p.y);
    const ratio = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = ratio;
    ctx.fillStyle = p.color || '#ffb347';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.4, p.size * v.zoom * ratio), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawShip(ctx, state, v) {
  const ship = state.ship;
  const [x, y] = worldToScreen(state, ship.x, ship.y);
  const s = 0.8 + v.zoom * 0.45;
  const now = state.time;

  // Soft engine glow under the hull.
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 26 * s);
  glow.addColorStop(0, 'rgba(55, 200, 232, 0.30)');
  glow.addColorStop(1, 'rgba(55, 200, 232, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 26 * s, y - 26 * s, 52 * s, 52 * s);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = (13 + Math.random() * 9) * s;
    const fg = ctx.createLinearGradient(-11 * s, 0, -11 * s - flick, 0);
    fg.addColorStop(0, 'rgba(255, 240, 190, 0.98)');
    fg.addColorStop(0.35, 'rgba(255, 170, 60, 0.85)');
    fg.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-11 * s, -5.5 * s);
    ctx.lineTo(-11 * s - flick, 0);
    ctx.lineTo(-11 * s, 5.5 * s);
    ctx.closePath();
    ctx.fill();
  }
  // Wings, hull, canopy: a silhouette you can pick out of any frame.
  ctx.fillStyle = '#2b4a73';
  ctx.beginPath();
  ctx.moveTo(-4 * s, 0);
  ctx.lineTo(-13 * s, -11 * s);
  ctx.lineTo(-9 * s, -2 * s);
  ctx.lineTo(-9 * s, 2 * s);
  ctx.lineTo(-13 * s, 11 * s);
  ctx.closePath();
  ctx.fill();
  const hullGrad = ctx.createLinearGradient(0, -8 * s, 0, 8 * s);
  hullGrad.addColorStop(0, '#f4f9ff');
  hullGrad.addColorStop(0.5, '#c8d9ec');
  hullGrad.addColorStop(1, '#7e97b5');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = '#37c8e8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(17 * s, 0);
  ctx.lineTo(-10 * s, -8.5 * s);
  ctx.lineTo(-5 * s, 0);
  ctx.lineTo(-10 * s, 8.5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#37c8e8';
  ctx.beginPath();
  ctx.ellipse(5 * s, 0, 4.4 * s, 2.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(-7 * s, -6 * s, 1.3 * s, 0, Math.PI * 2);
  ctx.arc(-7 * s, 6 * s, 1.3 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawScanFx(ctx, state, v, x, y, now);
  drawHarvestFx(ctx, state, v, x, y, now);
}

function drawScanFx(ctx, state, v, shipX, shipY, now) {
  if (!state.scan.active || !state.scan.target) return;
  const t = state.scan.target;
  const [tx, ty] = worldToScreen(state, t.x, t.y);
  const r = t.size * v.zoom + 14;
  // Ping rings sweeping outward from the ship.
  for (let i = 0; i < 2; i++) {
    const ph = (now * 0.7 + i * 0.5) % 1;
    const d = Math.hypot(tx - shipX, ty - shipY);
    ctx.strokeStyle = `rgba(55, 200, 232, ${0.35 * (1 - ph)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(shipX, shipY, d * ph, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(55, 200, 232, 0.22)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(tx, ty, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#37c8e8';
  ctx.beginPath();
  ctx.arc(tx, ty, r, -Math.PI / 2, -Math.PI / 2 + state.scan.progress * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#9fe8ff';
  ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING… ${Math.floor(state.scan.progress * 100)}%`, tx, ty - r - 24);
}

function drawHarvestFx(ctx, state, v, shipX, shipY, now) {
  if (!state.harvest.active || !state.harvest.target) return;
  const t = state.harvest.target;
  const [tx, ty] = worldToScreen(state, t.x, t.y);
  ctx.strokeStyle = 'rgba(126, 224, 129, 0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = -now * 40;
  ctx.beginPath();
  ctx.moveTo(shipX, shipY);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  // Motes of cargo stream up the beam.
  ctx.fillStyle = '#baffc9';
  for (let i = 0; i < 3; i++) {
    const f = (now * 0.8 + i / 3) % 1;
    ctx.beginPath();
    ctx.arc(shipX + (tx - shipX) * f, shipY + (ty - shipY) * f, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7ee081';
  ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARVESTING…', (shipX + tx) / 2, (shipY + ty) / 2 - 10);
  void v;
}

function drawAutopilot(ctx, state, v) {
  if (!state.autopilot) return;
  const [x, y] = worldToScreen(state, state.ship.x, state.ship.y);
  const [tx, ty] = worldToScreen(state, state.autopilot.x, state.autopilot.y);
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.lineDashOffset = -state.time * 30;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  // Target reticle.
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
  ctx.beginPath();
  ctx.arc(tx, ty, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tx - 17, ty);
  ctx.lineTo(tx - 7, ty);
  ctx.moveTo(tx + 7, ty);
  ctx.lineTo(tx + 17, ty);
  ctx.moveTo(tx, ty - 17);
  ctx.lineTo(tx, ty - 7);
  ctx.moveTo(tx, ty + 7);
  ctx.lineTo(tx, ty + 17);
  ctx.stroke();
  label(ctx, `AUTOPILOT → ${state.autopilot.name.toUpperCase()}`,
    x + (tx - x) * 0.35, y + (ty - y) * 0.35 - 14, '#ffd166');
  void v;
}

function drawFloaters(ctx, state, v) {
  ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const [x, y] = worldToScreen(state, f.x, f.y);
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.strokeStyle = 'rgba(2, 6, 14, 0.85)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, x, y);
  }
  ctx.globalAlpha = 1;
  void v;
}

// ---------- minimap & chart tag ----------

function drawMinimap(ctx, state) {
  const W = 198;
  const H = 132;
  const X = 14;
  const Y = VIEW_H - H - 14;
  const sx = W / WORLD_WIDTH;
  const sy = H / WORLD_HEIGHT;
  ctx.fillStyle = 'rgba(5, 11, 24, 0.82)';
  ctx.strokeStyle = '#1e3a5f';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.rect(X, Y, W, H);
  ctx.fill();
  ctx.stroke();
  ctx.font = '600 9px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7fa3c7';
  ctx.fillText('REACH CHART · TAB FOR FULL MAP', X + 7, Y + 13);

  const { system } = state;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(X + system.star.x * sx, Y + system.star.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const p of system.planets) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(X + p.x * sx, Y + p.y * sy, 2.6, 0, Math.PI * 2);
    ctx.fill();
    if (p.surveyed) {
      ctx.strokeStyle = '#7ee081';
      ctx.beginPath();
      ctx.arc(X + p.x * sx, Y + p.y * sy, 4.4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  for (const a of system.anomalies) {
    ctx.fillStyle = a.found ? '#7ee081' : '#ffd166';
    ctx.save();
    ctx.translate(X + a.x * sx, Y + a.y * sy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }
  ctx.fillStyle = '#7ee081';
  ctx.fillRect(X + system.station.x * sx - 2.5, Y + system.station.y * sy - 2.5, 5, 5);
  // Viewport frame and the ship.
  const v = view(state);
  ctx.strokeStyle = 'rgba(230, 242, 255, 0.30)';
  ctx.strokeRect(
    X + (v.cx - VIEW_W / (2 * v.zoom)) * sx,
    Y + (v.cy - VIEW_H / (2 * v.zoom)) * sy,
    (VIEW_W / v.zoom) * sx,
    (VIEW_H / v.zoom) * sy);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(X + state.ship.x * sx, Y + state.ship.y * sy, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawChartTag(ctx) {
  ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(3, 8, 18, 0.55)';
  const text = 'FULL CHART — THE AURELIA REACH · TAB: FOLLOW THE LUMEN';
  const w = ctx.measureText(text).width;
  ctx.fillRect(VIEW_W / 2 - w / 2 - 8, VIEW_H - 30, w + 16, 18);
  ctx.fillStyle = '#7fa3c7';
  ctx.fillText(text, VIEW_W / 2, VIEW_H - 17);
}
