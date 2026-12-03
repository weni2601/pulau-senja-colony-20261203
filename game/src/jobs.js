// What each job does: where its worker walks to, how long the work takes,
// and what it brings home. Jobs only read the world and return a target;
// colonists.js drives the walking and the carrying.
import { TILE, SEASONS } from './config.js';
import { nearestTile, countBuilt, seasonOf } from './world.js';

/** Find the next work target for a colonist, or null when there is nothing.
 *  Workers spread out: a farmer will not pick a field another farmer is
 *  already working, and a chopper/miner will not pick a tile right next to
 *  another worker's tile, so the map never piles five name tags on one spot. */
export function findTarget(c, world) {
  const storm = world.event !== null && world.event.key === 'badai';
  const busyBuildings = new Set();
  const busyTiles = [];
  for (const o of world.colonists) {
    if (o === c || !o.target) continue;
    if (o.target.building) busyBuildings.add(o.target.building.id);
    if (o.target.tile) busyTiles.push(o.target.tile);
  }
  if (storm && c.job !== 'pembangun') return { kind: 'shelter' };
  if (c.job === 'pembangun') {
    // Nearest unfinished building first; otherwise help chop wood.
    let best = null;
    let bestD = Infinity;
    for (const b of world.buildings) {
      if (b.built) continue;
      const cx = (b.gx + 1) * TILE;
      const cy = (b.gy + 1) * TILE;
      const d = (cx - c.x) * (cx - c.x) + (cy - c.y) * (cy - c.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (best) return { kind: 'build', building: best, x: (best.gx + 1) * TILE, y: (best.gy + 2) * TILE + 8 };
    return findTarget({ ...c, job: 'penebang' }, world);
  }
  if (c.job === 'penebang' || c.job === 'pengumpul') {
    // Nearest forest tile that is not already being worked (or near one).
    let best = null;
    let bestD = Infinity;
    for (let y = 0; y < 20; y += 1) {
      for (let x = 0; x < 30; x += 1) {
        if (world.tiles[y][x] !== 'forest') continue;
        if (busyTiles.some((t) => Math.abs(t.x - x) + Math.abs(t.y - y) <= 1)) continue;
        const cx = x * TILE + TILE / 2;
        const cy = y * TILE + TILE / 2;
        const d = (cx - c.x) * (cx - c.x) + (cy - c.y) * (cy - c.y);
        if (d < bestD) { bestD = d; best = { x, y, cx, cy }; }
      }
    }
    const t = best ?? nearestTile(world, 'forest', c.x, c.y);
    if (!t) return null;
    return { kind: c.job === 'penebang' ? 'chop' : 'gather', tile: t, x: t.cx, y: t.cy + TILE / 2 + 4 };
  }
  if (c.job === 'petani') {
    // A ripe field first, then an empty planted field to tend, then plant a new one.
    // Prefer a field no other farmer is already working.
    const fields = [];
    for (const b of world.buildings) {
      if (b.key !== 'ladang' || !b.built) continue;
      const cx = (b.gx + 1) * TILE;
      const cy = (b.gy + 1) * TILE;
      const d = (cx - c.x) * (cx - c.x) + (cy - c.y) * (cy - c.y);
      fields.push({ b, d, busy: busyBuildings.has(b.id) });
    }
    fields.sort((a, z) => (a.busy - z.busy) || (a.d - z.d));
    const best = fields.length > 0 ? fields[0].b : null;
    if (!best) return null;
    const cx = (best.gx + 1) * TILE;
    const cy = (best.gy + 1) * TILE;
    if (best.growth >= 1) return { kind: 'harvest', building: best, x: cx, y: cy + TILE + 4 };
    if (!best.planted) return { kind: 'plant', building: best, x: cx, y: cy + TILE + 4 };
    return { kind: 'tend', building: best, x: cx, y: cy + TILE + 4 };
  }
  if (c.job === 'nelayan') {
    if (storm) return { kind: 'shelter' };
    let best = null;
    let bestD = Infinity;
    for (const b of world.buildings) {
      if (b.key !== 'dermaga' || !b.built) continue;
      const cx = (b.gx + 1) * TILE;
      const cy = (b.gy + 1) * TILE;
      const d = (cx - c.x) * (cx - c.x) + (cy - c.y) * (cy - c.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    if (!best) return findTarget({ ...c, job: 'pengumpul' }, world);
    return { kind: 'fish', building: best, x: (best.gx + 1) * TILE, y: (best.gy + 1) * TILE };
  }
  if (c.job === 'penambang') {
    // Nearest rock tile that is not already being worked (or near one).
    let best = null;
    let bestD = Infinity;
    for (let y = 0; y < 20; y += 1) {
      for (let x = 0; x < 30; x += 1) {
        if (world.tiles[y][x] !== 'rock') continue;
        if (busyTiles.some((t) => Math.abs(t.x - x) + Math.abs(t.y - y) <= 1)) continue;
        const cx = x * TILE + TILE / 2;
        const cy = y * TILE + TILE / 2;
        const d = (cx - c.x) * (cx - c.x) + (cy - c.y) * (cy - c.y);
        if (d < bestD) { bestD = d; best = { x, y, cx, cy }; }
      }
    }
    const t = best ?? nearestTile(world, 'rock', c.x, c.y);
    if (!t) return null;
    return { kind: 'mine', tile: t, x: t.cx, y: t.cy + TILE / 2 + 4 };
  }
  return null;
}

/** Seconds one unit of work takes for this job in this season. */
export function workSeconds(job, world) {
  const season = seasonOf(world.day);
  const base = { chop: 3, gather: 3.5, plant: 2, tend: 2, harvest: 3, fish: 4, mine: 4, build: 2.5 }[job] ?? 3;
  if (job === 'harvest' && season.key === 'panen') return base * 0.8;
  if (job === 'fish' && season.key === 'kemarau') return base * 1.2;
  return base;
}

/** Apply the yield of a finished unit of work. Returns a short label for the float text. */
export function applyYield(c, world, kind) {
  const season = seasonOf(world.day);
  const failed = world.event !== null && world.event.key === 'gagal';
  const cap = (n) => n; // addRes caps internally
  if (kind === 'chop') {
    world.stats.chopped += 1;
    c.carry = { key: 'kayu', n: 4 };
    return '+4 🪵';
  }
  if (kind === 'gather') {
    c.carry = { key: 'makanan', n: 3 };
    return '+3 🌽';
  }
  if (kind === 'plant') {
    c.target.building.planted = true;
    c.target.building.growth = 0.05;
    return 'Ditanam 🌱';
  }
  if (kind === 'tend') {
    c.target.building.growth = Math.min(1, c.target.building.growth + 0.25);
    return 'Disiram 💧';
  }
  if (kind === 'harvest') {
    const n = failed ? 4 : season.key === 'panen' ? 10 : 8;
    world.stats.harvested += 1;
    c.target.building.growth = 0;
    c.target.building.planted = false;
    c.carry = { key: 'makanan', n };
    return `+${n} 🌽`;
  }
  if (kind === 'fish') {
    world.stats.fished += 1;
    c.carry = { key: 'makanan', n: 5 };
    return '+5 🐟';
  }
  if (kind === 'mine') {
    world.stats.mined += 1;
    c.carry = { key: 'batu', n: 4 };
    return '+4 🪨';
  }
  if (kind === 'build') {
    const b = c.target.building;
    b.progress = Math.min(1, b.progress + 0.25);
    if (b.progress >= 1 && !b.built) {
      b.built = true;
      return 'Selesai! 🎉';
    }
    return 'Membangun 🔨';
  }
  return '';
}

/** Where a colonist drops its carry off: the nearest storage (balai or
 *  gudang) to the colonist, so carriers spread out instead of queueing at
 *  one door. */
export function storePoint(world, c) {
  let best = null;
  let bestD = Infinity;
  for (const b of world.buildings) {
    if (!b.built || (b.key !== 'gudang' && b.key !== 'balai')) continue;
    const cx = (b.gx + 1) * TILE;
    const cy = (b.gy + 2) * TILE + 6;
    const d = (cx - c.x) * (cx - c.x) + (cy - c.y) * (cy - c.y);
    if (d < bestD) { bestD = d; best = { x: cx, y: cy }; }
  }
  return best ?? { x: 480, y: 320 };
}

/** Nearest shelter (pondok or balai) for storm time. */
export function shelterPoint(world, c) {
  let best = null;
  let bestD = Infinity;
  for (const b of world.buildings) {
    if (!b.built || (b.key !== 'pondok' && b.key !== 'balai')) continue;
    const cx = (b.gx + 1) * TILE;
    const cy = (b.gy + 1) * TILE;
    const d = (cx - c.x) * (cx - c.x) + (cy - c.y) * (cy - c.y);
    if (d < bestD) { bestD = d; best = { x: cx, y: cy }; }
  }
  return best ?? { x: 480, y: 320 };
}

export { SEASONS, countBuilt };
