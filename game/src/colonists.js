// The colonists: six named founders (and later arrivals) who walk the island,
// work their job, and carry the yield home. A tiny state machine per
// colonist — idle, walk, work, carry, shelter — driven by jobs.js. Movement
// is axis-separated, so a colonist slides around a building instead of
// walking through it. Nothing here touches the DOM or the canvas.
import { TILE, WALK_SPEED, COLS, ROWS } from './config.js';
import { findTarget, workSeconds, applyYield, storePoint, shelterPoint } from './jobs.js';
import { addRes, T } from './world.js';

/** Is a point (px) inside any built building's footprint? */
function blocked(world, x, y) {
  for (const b of world.buildings) {
    const x0 = b.gx * TILE + 4;
    const y0 = b.gy * TILE + 4;
    const x1 = (b.gx + b.size) * TILE - 4;
    const y1 = (b.gy + b.size) * TILE - 4;
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return true;
  }
  return false;
}

/** Walk toward (tx, ty) for dt seconds, sliding around buildings. */
function walkToward(world, c, tx, ty, dt) {
  const step = WALK_SPEED * dt;
  const dx = tx - c.x;
  const dy = ty - c.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 2) return true;
  const nx = c.x + (dx / d) * step;
  const ny = c.y + (dy / d) * step;
  // Axis-separated: try x, then y, so walls are slid along, not crossed.
  if (!blocked(world, nx, c.y)) c.x = nx;
  if (!blocked(world, c.x, ny)) c.y = ny;
  c.x = Math.max(8, Math.min(COLS * TILE - 8, c.x));
  c.y = Math.max(8, Math.min(ROWS * TILE - 8, c.y));
  c.bob += dt * 10;
  return Math.abs(tx - c.x) < 4 && Math.abs(ty - c.y) < 4;
}

/** One fixed-step update for a single colonist. */
export function updateColonist(world, c, dt) {
  if (c.state === 'idle') {
    const target = findTarget(c, world);
    if (!target) { c.state = 'idle'; return; }
    c.target = target;
    if (target.kind === 'shelter') {
      const p = shelterPoint(world, c);
      c.tx = p.x; c.ty = p.y;
      c.state = 'shelter';
    } else {
      c.tx = target.x; c.ty = target.y;
      c.state = 'walk';
    }
    return;
  }
  if (c.state === 'shelter') {
    if (walkToward(world, c, c.tx, c.ty, dt)) c.shelter = true;
    const storm = world.event !== null && world.event.key === 'badai';
    if (!storm) { c.shelter = false; c.state = 'idle'; c.target = null; }
    return;
  }
  if (c.state === 'walk') {
    if (walkToward(world, c, c.tx, c.ty, dt)) {
      c.state = 'work';
      c.workT = 0;
      c.workNeed = workSeconds(c.target.kind, world);
    }
    return;
  }
  if (c.state === 'work') {
    c.workT += dt;
    c.bob += dt * 14;
    if (c.workT >= c.workNeed) {
      const kind = c.target.kind;
      const label = applyYield(c, world, kind);
      c.float = { text: label, t: 1.2 };
      if (kind === 'chop' && c.target.tile) {
        world.tiles[c.target.tile.y][c.target.tile.x] = T.GRASS;
      }
      if (kind === 'mine' && c.target.tile) {
        world.tiles[c.target.tile.y][c.target.tile.x] = T.GRASS;
      }
      if (kind === 'build') {
        // Keep hammering the same building until it is done.
        if (!c.target.building.built) { c.workT = 0; c.workNeed = workSeconds('build', world); return; }
        c.state = 'idle'; c.target = null; return;
      }
      if (kind === 'plant' || kind === 'tend') { c.state = 'idle'; c.target = null; return; }
      // Carrying jobs: walk the yield home (nearest storage).
      const p = storePoint(world, c);
      c.tx = p.x; c.ty = p.y;
      c.state = 'carry';
    }
    return;
  }
  if (c.state === 'carry') {
    if (walkToward(world, c, c.tx, c.ty, dt)) {
      if (c.carry) addRes(world, c.carry.key, c.carry.n);
      c.carry = null;
      c.state = 'idle';
      c.target = null;
    }
    return;
  }
}

/** Advance every colonist one fixed step. */
export function updateColonists(world, dt) {
  for (const c of world.colonists) {
    updateColonist(world, c, dt);
    if (c.float) {
      c.float.t -= dt;
      if (c.float.t <= 0) c.float = null;
    }
  }
}

/** Human-readable status line for the side panel. */
export function statusText(c) {
  if (c.state === 'shelter') return 'Berlindung ⛈';
  if (c.state === 'walk') return 'Menuju kerja…';
  if (c.state === 'work') {
    const doing = { chop: 'Menebang 🌲', gather: 'Memungut 🧺', plant: 'Menanam 🌱', tend: 'Menyiram 💧', harvest: 'Memanen 🌾', fish: 'Memancing 🎣', mine: 'Menambang ⛏', build: 'Membangun 🔨' }[c.target?.kind] ?? 'Bekerja…';
    return doing;
  }
  if (c.state === 'carry') return 'Membawa hasil 📦';
  return 'Siap kerja';
}
