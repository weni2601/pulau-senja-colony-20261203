// Everything the eye sees on the map canvas: terrain, sea, buildings,
// colonists, weather and night. Pure drawing — it reads the world and a
// camera, and never changes either. The camera is { zoom, cx, cy } in map
// pixels; zoom 1 shows the whole island, a bigger zoom frames one work
// cluster for the close-up screenshot.
import { TILE, COLS, ROWS, MAP_W, MAP_H, PALETTE, FONT, BUILDINGS, JOBS } from './config.js';
import { hash2, clamp } from './random.js';
import { T, seasonOf, partOfDay } from './world.js';
import { isStorm } from './events.js';

const SKIN = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524'];

/** Fill a rounded rectangle path (no ctx.roundRect dependency). */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draw the map. `view` carries camera, hover tile, placement ghost. */
export function draw(ctx, world, view) {
  const cam = view.camera ?? { zoom: 1, cx: MAP_W / 2, cy: MAP_H / 2 };
  ctx.clearRect(0, 0, MAP_W, MAP_H);
  ctx.save();
  const scale = cam.zoom;
  ctx.translate(MAP_W / 2 - cam.cx * scale, MAP_H / 2 - cam.cy * scale);
  ctx.scale(scale, scale);
  drawTerrain(ctx, world);
  drawBuildings(ctx, world);
  drawColonists(ctx, world);
  drawPlacement(ctx, world, view);
  ctx.restore();
  drawWeather(ctx, world);
  drawNight(ctx, world);
}

function tileColor(type, x, y, seed) {
  const v = hash2(x, y, seed);
  if (type === T.SEA) return v < 0.5 ? '#2e7f9e' : '#2a7594';
  if (type === T.SAND) return v < 0.5 ? '#e8d29a' : '#e2cb90';
  if (type === T.GRASS) return v < 0.33 ? '#7fae5a' : v < 0.66 ? '#77a854' : '#86b464';
  if (type === T.FOREST) return v < 0.5 ? '#5d9a55' : '#578f50';
  if (type === T.ROCK) return v < 0.5 ? '#8b9a86' : '#84947f';
  if (type === T.PATH) return v < 0.5 ? '#c9a876' : '#c2a071';
  return '#7fae5a';
}

function drawTerrain(ctx, world) {
  const t = world.elapsed;
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const type = world.tiles[y][x];
      ctx.fillStyle = tileColor(type, x, y, world.seed);
      ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      if (type === T.SEA) {
        // Two slow wave lines per tile, phase from elapsed time.
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.5;
        for (let w = 0; w < 2; w += 1) {
          const wy = y * TILE + 9 + w * 13 + Math.sin(t * 0.9 + x * 1.7 + w * 2.4) * 2;
          ctx.beginPath();
          ctx.moveTo(x * TILE + 4, wy);
          ctx.quadraticCurveTo(x * TILE + 16, wy - 3, x * TILE + 28, wy);
          ctx.stroke();
        }
      } else if (type === T.GRASS) {
        // A few grass tufts, fixed per tile by hash.
        const h = hash2(x, y, world.seed + 7);
        if (h < 0.55) {
          ctx.strokeStyle = 'rgba(46,90,32,0.5)';
          ctx.lineWidth = 1;
          const gx = x * TILE + 6 + h * 20;
          const gy = y * TILE + 10 + hash2(x, y, world.seed + 11) * 14;
          ctx.beginPath();
          ctx.moveTo(gx, gy); ctx.lineTo(gx - 2, gy - 5);
          ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 4, gy - 6);
          ctx.moveTo(gx + 6, gy); ctx.lineTo(gx + 8, gy - 4);
          ctx.stroke();
        }
      } else if (type === T.FOREST) {
        // Two small trees with grass showing between them, never a solid mass.
        drawTree(ctx, x * TILE + 11, y * TILE + 13, 0.68);
        drawTree(ctx, x * TILE + 22, y * TILE + 23, 0.55);
      } else if (type === T.ROCK) {
        // A few small boulders, not one huge slab: the ridge stays readable.
        ctx.fillStyle = '#7c8894';
        ctx.beginPath();
        ctx.arc(x * TILE + 10, y * TILE + 20, 6, 0, 6.29);
        ctx.arc(x * TILE + 21, y * TILE + 12, 5, 0, 6.29);
        ctx.arc(x * TILE + 23, y * TILE + 24, 4, 0, 6.29);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.arc(x * TILE + 8, y * TILE + 18, 2, 0, 6.29);
        ctx.arc(x * TILE + 20, y * TILE + 10, 1.8, 0, 6.29);
        ctx.fill();
      } else if (type === T.PATH) {
        // Packed dirt: a few darker pebbles.
        const h = hash2(x, y, world.seed + 5);
        if (h < 0.4) {
          ctx.fillStyle = 'rgba(120,90,50,0.55)';
          ctx.beginPath();
          ctx.arc(x * TILE + 8 + h * 16, y * TILE + 10 + h * 12, 2, 0, 6.29);
          ctx.fill();
        }
      } else if (type === T.SAND) {
        const h = hash2(x, y, world.seed + 3);
        if (h < 0.3) {
          ctx.fillStyle = 'rgba(180,150,90,0.6)';
          ctx.beginPath();
          ctx.arc(x * TILE + 8 + h * 16, y * TILE + 10 + h * 12, 2, 0, 6.29);
          ctx.fill();
        }
      }
    }
  }
}

function drawTree(ctx, x, y, s) {
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 1.5 * s, y, 3 * s, 7 * s);
  ctx.fillStyle = '#2f6b34';
  ctx.beginPath();
  ctx.arc(x, y - 2 * s, 7 * s, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#3e7d44';
  ctx.beginPath();
  ctx.arc(x - 3 * s, y + 1 * s, 5 * s, 0, 6.29);
  ctx.arc(x + 3 * s, y + 1 * s, 5 * s, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.arc(x - 2 * s, y - 4 * s, 3 * s, 0, 6.29);
  ctx.fill();
}

function drawBuildings(ctx, world) {
  for (const b of world.buildings) drawBuilding(ctx, world, b);
}

function drawBuilding(ctx, world, b) {
  const x0 = b.gx * TILE;
  const y0 = b.gy * TILE;
  const w = b.size * TILE;
  if (!b.built) {
    // Under construction: wooden frame, planks, progress bar.
    ctx.fillStyle = '#a1887f';
    ctx.fillRect(x0 + 6, y0 + 10, w - 12, w - 16);
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2;
    ctx.strokeRect(x0 + 6, y0 + 10, w - 12, w - 16);
    ctx.beginPath();
    ctx.moveTo(x0 + 6, y0 + 10); ctx.lineTo(x0 + w - 6, y0 + w - 6);
    ctx.moveTo(x0 + w - 6, y0 + 10); ctx.lineTo(x0 + 6, y0 + w - 6);
    ctx.stroke();
    ctx.fillStyle = '#333';
    ctx.fillRect(x0 + 4, y0 - 8, w - 8, 5);
    ctx.fillStyle = '#ffa726';
    ctx.fillRect(x0 + 5, y0 - 7, (w - 10) * b.progress, 3);
    return;
  }
  if (b.key === 'balai') {
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(x0 + 8, y0 + 26, w - 16, w - 30);
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(x0 + 26, y0 + 40, 12, w - 44);
    ctx.fillStyle = '#d7a24a';
    ctx.beginPath();
    ctx.moveTo(x0 + 2, y0 + 28);
    ctx.lineTo(x0 + w / 2, y0 + 4);
    ctx.lineTo(x0 + w - 2, y0 + 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b9822e';
    ctx.beginPath();
    ctx.moveTo(x0 + w / 2 - 8, y0 + 12);
    ctx.lineTo(x0 + w / 2 + 8, y0 + 12);
    ctx.lineTo(x0 + w / 2, y0 + 4);
    ctx.closePath();
    ctx.fill();
    // Flag.
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0 + w / 2, y0 + 4); ctx.lineTo(x0 + w / 2, y0 - 14);
    ctx.stroke();
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.moveTo(x0 + w / 2, y0 - 14);
    ctx.lineTo(x0 + w / 2 + 14, y0 - 10);
    ctx.lineTo(x0 + w / 2, y0 - 6);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (b.key === 'pondok') {
    ctx.fillStyle = '#a1887f';
    ctx.fillRect(x0 + 10, y0 + 30, w - 20, w - 34);
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(x0 + 26, y0 + 42, 12, w - 46);
    ctx.fillStyle = '#d7a24a';
    ctx.beginPath();
    ctx.moveTo(x0 + 4, y0 + 32);
    ctx.lineTo(x0 + w / 2, y0 + 10);
    ctx.lineTo(x0 + w - 4, y0 + 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffca28';
    ctx.fillRect(x0 + 14, y0 + 36, 8, 8);
    // Chimney smoke, drifting with elapsed time.
    const s = (world.elapsed * 0.5 + b.id) % 1;
    ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - s)})`;
    ctx.beginPath();
    ctx.arc(x0 + w - 16 + Math.sin(s * 5) * 3, y0 + 14 - s * 14, 3 + s * 3, 0, 6.29);
    ctx.fill();
    return;
  }
  if (b.key === 'ladang') {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(x0 + 4, y0 + 6, w - 8, w - 10);
    ctx.strokeStyle = '#5d3a1e';
    ctx.lineWidth = 1;
    for (let r = 0; r < 4; r += 1) {
      const ry = y0 + 14 + r * 12;
      ctx.beginPath();
      ctx.moveTo(x0 + 6, ry); ctx.lineTo(x0 + w - 6, ry);
      ctx.stroke();
    }
    const g = b.growth;
    if (b.planted && g > 0.05) {
      const h = 4 + g * 10;
      ctx.fillStyle = g >= 1 ? '#f2c94c' : '#7cb342';
      for (let r = 0; r < 4; r += 1) {
        for (let cI = 0; cI < 5; cI += 1) {
          const cx = x0 + 10 + cI * 11;
          const cy = y0 + 14 + r * 12;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx - 2, cy - h);
          ctx.lineTo(cx + 2, cy - h);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    return;
  }
  if (b.key === 'tambang') {
    ctx.fillStyle = '#78909c';
    ctx.beginPath();
    ctx.moveTo(x0 + 6, y0 + w - 4);
    ctx.lineTo(x0 + 14, y0 + 12);
    ctx.lineTo(x0 + w - 14, y0 + 8);
    ctx.lineTo(x0 + w - 6, y0 + w - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#37474f';
    ctx.beginPath();
    ctx.arc(x0 + w / 2, y0 + w - 4, 12, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 + w / 2 - 8, y0 + w - 16);
    ctx.lineTo(x0 + w / 2 + 8, y0 + w - 16);
    ctx.stroke();
    return;
  }
  if (b.key === 'dermaga') {
    // Wooden pier: planks from the hut root westward until they reach the
    // sea, so the pier always meets the water whatever the shore curve.
    let seaX = x0;
    for (let y = b.gy; y < b.gy + b.size; y += 1) {
      for (let x = 0; x < b.gx; x += 1) {
        if (world.tiles[y][x] === T.SEA) seaX = Math.min(seaX, (x + 1) * TILE);
      }
    }
    const pierX0 = seaX < x0 ? seaX : x0 - 26;
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(pierX0, y0 + 20, x0 + w - pierX0, 24);
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 1;
    for (let px = pierX0 + 8; px < x0 + w - 4; px += 18) {
      ctx.beginPath();
      ctx.moveTo(px, y0 + 20);
      ctx.lineTo(px, y0 + 44);
      ctx.stroke();
    }
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(pierX0 + 2, y0 + 18, 4, 28);
    ctx.fillRect(pierX0 + 2, y0 + 38, 4, 28);
    // A little hut at the pier root.
    ctx.fillStyle = '#a1887f';
    ctx.fillRect(x0 + 30, y0 + 22, 26, 22);
    ctx.fillStyle = '#d7a24a';
    ctx.beginPath();
    ctx.moveTo(x0 + 26, y0 + 24);
    ctx.lineTo(x0 + 43, y0 + 10);
    ctx.lineTo(x0 + 60, y0 + 24);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (b.key === 'gudang') {
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(x0 + 6, y0 + 24, w - 12, w - 28);
    ctx.fillStyle = '#d7a24a';
    ctx.beginPath();
    ctx.moveTo(x0 + 2, y0 + 26);
    ctx.lineTo(x0 + w / 2, y0 + 6);
    ctx.lineTo(x0 + w - 2, y0 + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a1887f';
    ctx.fillRect(x0 + 8, y0 + w - 18, 14, 14);
    ctx.fillRect(x0 + 26, y0 + w - 18, 14, 14);
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 + 8, y0 + w - 18, 14, 14);
    ctx.strokeRect(x0 + 26, y0 + w - 18, 14, 14);
    return;
  }
}

function drawColonists(ctx, world) {
  for (const c of world.colonists) {
    const bob = Math.sin(c.bob) * (c.state === 'walk' || c.state === 'work' ? 1.5 : 0.5);
    const x = c.x;
    const y = c.y + bob * 0.4;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, c.y + 9, 7, 3, 0, 0, 6.29);
    ctx.fill();
    // Body (shirt colour) and head.
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(x, y + 2, 6, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = SKIN[c.id % SKIN.length];
    ctx.beginPath();
    ctx.arc(x, y - 6, 5, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#3e2723';
    ctx.beginPath();
    ctx.arc(x, y - 8, 5, Math.PI, 0);
    ctx.fill();
    // Carried goods above the head.
    if (c.carry) {
      ctx.font = '11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(c.carry.key === 'kayu' ? '🪵' : c.carry.key === 'batu' ? '🪨' : '🌽', x, y - 26);
    }
    // Work progress ring.
    if (c.state === 'work' && c.workNeed > 0) {
      const p = clamp(c.workT / c.workNeed, 0, 1);
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - 6, 10, -Math.PI / 2, -Math.PI / 2 + p * 6.283);
      ctx.stroke();
      ctx.strokeStyle = '#ffca28';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y - 6, 10, -Math.PI / 2, -Math.PI / 2 + p * 6.283);
      ctx.stroke();
    }
    // Name label on a dark pill, so it stays readable even when two
    // colonists stand close together; job icon at its left.
    const nameW = ctx.measureText(c.name).width;
    ctx.font = 'bold 11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,24,20,0.78)';
    roundRect(ctx, x - nameW / 2 - 14, y - 26, nameW + 28, 14, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(c.name, x + 4, y - 15);
    const job = JOBS[c.job];
    if (job) {
      ctx.font = '10px ' + FONT;
      ctx.fillText(job.icon, x - nameW / 2 - 9, y - 15);
    }
    // Floating yield text, high above the label so it never covers a name.
    if (c.float) {
      ctx.globalAlpha = clamp(c.float.t, 0, 1);
      ctx.font = 'bold 12px ' + FONT;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(20,24,20,0.85)';
      ctx.strokeText(c.float.text, x, y - 42);
      ctx.fillStyle = '#ffeb3b';
      ctx.fillText(c.float.text, x, y - 42);
      ctx.globalAlpha = 1;
    }
  }
}

function drawPlacement(ctx, world, view) {
  if (!view.placing || !view.hover) return;
  const def = BUILDINGS[view.placing];
  if (!def) return;
  const x0 = view.hover.gx * TILE;
  const y0 = view.hover.gy * TILE;
  const w = def.size * TILE;
  ctx.fillStyle = view.canPlace ? 'rgba(67,160,71,0.45)' : 'rgba(229,83,75,0.45)';
  ctx.fillRect(x0, y0, w, w);
  ctx.strokeStyle = view.canPlace ? '#43a047' : '#e5534b';
  ctx.lineWidth = 2;
  ctx.strokeRect(x0 + 1, y0 + 1, w - 2, w - 2);
  ctx.font = 'bold 12px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillStyle = view.canPlace ? '#2e7d32' : '#c62828';
  ctx.fillText(def.name, x0 + w / 2, y0 - 6);
}

function drawWeather(ctx, world) {
  if (world.rain <= 0) return;
  const n = Math.round(world.rain * 90);
  ctx.strokeStyle = 'rgba(180,210,240,0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i += 1) {
    const x = hash2(i, 3, world.seed) * MAP_W;
    const speed = 420 + hash2(i, 5, world.seed) * 180;
    const y = ((world.elapsed * speed + hash2(i, 7, world.seed) * MAP_H) % (MAP_H + 40)) - 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y + 12);
    ctx.stroke();
  }
}

function drawNight(ctx, world) {
  const part = partOfDay(world.time);
  const storm = isStorm(world);
  let alpha = 0;
  if (part === 3) alpha = 0.32;
  else if (part === 2) alpha = 0.10;
  if (storm) alpha = Math.max(alpha, 0.22);
  if (alpha <= 0) return;
  ctx.fillStyle = `rgba(8,14,44,${alpha})`;
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  // Warm lamp glow at every built house after dusk.
  if (part >= 2) {
    for (const b of world.buildings) {
      if (!b.built || (b.key !== 'pondok' && b.key !== 'balai' && b.key !== 'gudang')) continue;
      const cx = (b.gx + 1) * TILE;
      const cy = (b.gy + 1) * TILE;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 46);
      g.addColorStop(0, 'rgba(255,190,80,0.55)');
      g.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, 6.29);
      ctx.fill();
    }
  }
}
