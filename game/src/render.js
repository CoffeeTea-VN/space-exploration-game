// All canvas drawing: the starfield, Aurelia, orbits, worlds, the station,
// anomalies, the ship and its exhaust. One fixed view of the whole Reach so a
// screenshot always shows the map, the ship and the places worth reaching.

import { WORLD_WIDTH, WORLD_HEIGHT } from './world.js';
import { distance } from './rng.js';

const VIEW_W = 1280;
const VIEW_H = 800;
const SCALE = 0.5;
const OFF_X = (VIEW_W - WORLD_WIDTH * SCALE) / 2;
const OFF_Y = (VIEW_H - WORLD_HEIGHT * SCALE) / 2;

export function worldToScreen(x, y) {
  return [OFF_X + x * SCALE, OFF_Y + y * SCALE];
}

export function screenToWorld(x, y) {
  return [(x - OFF_X) / SCALE, (y - OFF_Y) / SCALE];
}

export function drawWorld(ctx, state) {
  const { system } = state;
  const now = state.time;
  drawBackground(ctx, system, now);
  drawOrbits(ctx, system);
  drawStar(ctx, system.star, now);
  drawAsteroids(ctx, system);
  drawAnomalies(ctx, system, now);
  drawStation(ctx, system.station, now);
  drawPlanets(ctx, state);
  drawParticles(ctx, state);
  drawShip(ctx, state);
  drawAutopilot(ctx, state);
}

function drawBackground(ctx, system, now) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#050914');
  g.addColorStop(0.55, '#03040a');
  g.addColorStop(1, '#0a0618');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  for (const n of system.nebulae) {
    const [x, y] = worldToScreen(n.x, n.y);
    const r = n.r * SCALE;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(${n.color}, 0.20)`);
    rg.addColorStop(1, `rgba(${n.color}, 0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (const s of system.stars) {
    const [x, y] = worldToScreen(s.x, s.y);
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(now * 1.5 + s.tw));
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.warm ? '#ffe9c4' : '#cfe4ff';
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawOrbits(ctx, system) {
  ctx.strokeStyle = 'rgba(120, 170, 230, 0.14)';
  ctx.lineWidth = 1;
  for (const p of system.planets) {
    if (p.orbitR === 0) continue;
    const [x, y] = worldToScreen(system.star.x, system.star.y);
    ctx.beginPath();
    ctx.ellipse(x, y, p.orbitR * SCALE, p.orbitR * SCALE * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStar(ctx, star, now) {
  const [x, y] = worldToScreen(star.x, star.y);
  const r = star.radius * SCALE;
  const pulse = 1 + 0.03 * Math.sin(now * 2);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 160, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  const core = ctx.createRadialGradient(x, y, 0, x, y, r * pulse);
  core.addColorStop(0, '#fff6d8');
  core.addColorStop(0.6, '#ffd166');
  core.addColorStop(1, '#ff8c2e');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('AURELIA', x - r - 10, y + 4);
}

function drawAsteroids(ctx, system) {
  ctx.fillStyle = '#8d8fa8';
  for (const rock of system.asteroids) {
    const [x, y] = worldToScreen(rock.x, rock.y);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.rot);
    ctx.beginPath();
    ctx.moveTo(-rock.r * SCALE, -rock.r * SCALE * 0.5);
    ctx.lineTo(0, -rock.r * SCALE);
    ctx.lineTo(rock.r * SCALE, -rock.r * SCALE * 0.3);
    ctx.lineTo(rock.r * SCALE * 0.7, rock.r * SCALE * 0.8);
    ctx.lineTo(-rock.r * SCALE * 0.6, rock.r * SCALE * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawAnomalies(ctx, system, now) {
  for (const a of system.anomalies) {
    const [x, y] = worldToScreen(a.x, a.y);
    const pulse = 0.5 + 0.5 * Math.sin(a.pulse);
    ctx.strokeStyle = a.found ? 'rgba(126, 224, 129, 0.8)' : `rgba(255, 209, 102, ${0.35 + 0.45 * pulse})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(x, y, 26 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd166';
    ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    if (a.kind === 'derelict') {
      ctx.fillStyle = '#b9c2d4';
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.5);
      ctx.fillRect(-14, -3, 28, 6);
      ctx.fillRect(2, -6, 8, 12);
      ctx.restore();
    } else if (a.kind === 'comet') {
      const tg = ctx.createLinearGradient(x, y, x - 46, y + 22);
      tg.addColorStop(0, 'rgba(120, 230, 255, 0.9)');
      tg.addColorStop(1, 'rgba(120, 230, 255, 0)');
      ctx.strokeStyle = tg;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 46, y + 22);
      ctx.stroke();
      ctx.fillStyle = '#c8f4ff';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#1a1026';
      ctx.strokeStyle = '#b388ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.rect(x - 6, y - 16, 12, 32);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = a.found ? '#7ee081' : '#ffd166';
    const labelX = Math.max(95, Math.min(VIEW_W - 95, x));
    ctx.fillText(a.found ? '✓ ' + a.name.toUpperCase() : '? ' + a.name.toUpperCase(), labelX, Math.max(14, y - 34));
  }
}

function drawStation(ctx, station, now) {
  const [x, y] = worldToScreen(station.x, station.y);
  ctx.strokeStyle = '#7ee081';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(now * 0.4);
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(16, 0);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#7ee081';
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MERIDIAN STATION', x + 22, y + 4);
}

function drawPlanets(ctx, state) {
  const { system, ship } = state;
  for (const p of system.planets) {
    const [x, y] = worldToScreen(p.x, p.y);
    const r = p.size * SCALE;
    if (p.ring) {
      ctx.strokeStyle = 'rgba(201, 167, 255, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.9, r * 0.55, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, p.color);
    g.addColorStop(1, p.color2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Moons.
    for (let m = 0; m < p.moons; m++) {
      const ma = p.moonAngle + (m * Math.PI * 2) / Math.max(1, p.moons);
      const mx = x + Math.cos(ma) * (r + 9);
      const my = y + Math.sin(ma) * (r + 9) * 0.8;
      ctx.fillStyle = '#c9d4e2';
      ctx.beginPath();
      ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eaf2fb';
    ctx.fillText(p.name.toUpperCase(), x, y - r - 8);
    ctx.font = '11px "Segoe UI", Arial, sans-serif';
    if (p.surveyed) {
      ctx.fillStyle = '#7ee081';
      ctx.fillText('✓ SURVEYED', x, y + r + 15);
    } else {
      const d = distance(ship.x, ship.y, p.x, p.y) - p.size;
      if (d < 260) {
        ctx.fillStyle = '#ffd166';
        ctx.fillText('PRESS E — SCAN', x, y + r + 15);
      } else {
        ctx.fillStyle = '#7fa3c7';
        ctx.fillText(p.kind.toUpperCase(), x, y + r + 15);
      }
    }
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const [x, y] = worldToScreen(p.x, p.y);
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(x, y, p.size * (p.life / p.maxLife), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, state) {
  const ship = state.ship;
  const [x, y] = worldToScreen(ship.x, ship.y);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 10 + Math.random() * 8;
    const fg = ctx.createLinearGradient(-12, 0, -12 - flick, 0);
    fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    fg.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f1fb';
  ctx.strokeStyle = '#37c8e8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#37c8e8';
  ctx.beginPath();
  ctx.arc(4, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Scan progress arc around the ship's target.
  if (state.scan.active && state.scan.target) {
    const t = state.scan.target;
    const [tx, ty] = worldToScreen(t.x, t.y);
    const r = t.size * SCALE + 14;
    ctx.strokeStyle = 'rgba(55, 200, 232, 0.25)';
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
    ctx.fillText(`SCANNING… ${Math.floor(state.scan.progress * 100)}%`, tx, ty - r - 26);
  }

  // Harvest beam.
  if (state.harvest.active && state.harvest.target) {
    const t = state.harvest.target;
    const [tx, ty] = worldToScreen(t.x, t.y);
    ctx.strokeStyle = 'rgba(126, 224, 129, 0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#7ee081';
    ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HARVESTING…', (x + tx) / 2, (y + ty) / 2 - 10);
  }
}

function drawAutopilot(ctx, state) {
  if (!state.autopilot) return;
  const [x, y] = worldToScreen(state.ship.x, state.ship.y);
  const [tx, ty] = worldToScreen(state.autopilot.x, state.autopilot.y);
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd166';
  ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`AUTOPILOT → ${state.autopilot.name.toUpperCase()}`, x + 14, y - 24);
}
