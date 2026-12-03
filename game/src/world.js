// The island and everything that changes in it: terrain, buildings,
// resources, the clock, seasons and daily events. Pure simulation — no
// drawing, no DOM — stepped in fixed 1/60 s chunks by main.js, so the same
// seed and the same inputs always give the same island and the same days.
import {
  TILE, COLS, ROWS, DAY_SECONDS, SEASON_DAYS, SEASONS, BUILDINGS,
  START_RES, BASE_POP_CAP, POP_PER_PONDOK, BASE_STORE_CAP, STORE_PER_GUDANG,
  FOOD_PER_COLONIST_DAY, FOUNDERS, ARRIVALS,
} from './config.js';
import { createRandom, int, pick, clamp } from './random.js';

export const T = { SEA: 'sea', SAND: 'sand', GRASS: 'grass', FOREST: 'forest', ROCK: 'rock', PATH: 'path' };

let buildingId = 1;
let colonistId = 1;

/** Make a fresh island for `seed`. Terrain is carved from the seed only. */
export function createWorld(seed) {
  const rng = createRandom(seed);
  const tiles = [];
  for (let y = 0; y < ROWS; y += 1) {
    const row = [];
    for (let x = 0; x < COLS; x += 1) row.push(T.GRASS);
    tiles.push(row);
  }
  // The bay: sea along the west edge, its shore curving in and out.
  for (let y = 0; y < ROWS; y += 1) {
    const shore = 3 + Math.round(Math.sin(y * 0.55) * 1.4 + Math.sin(y * 0.21 + 2) * 0.8);
    for (let x = 0; x < shore; x += 1) tiles[y][x] = T.SEA;
    tiles[y][shore] = T.SAND;
    if (shore + 1 < COLS) tiles[y][shore + 1] = T.SAND;
  }
  // A sandy cove at the south-east corner, where the pier village sits.
  // The middle is a lagoon (sea), ringed by sand — a second shore.
  for (let y = 16; y < ROWS; y += 1) {
    for (let x = 24; x < COLS; x += 1) {
      const d = (x - 24) + (y - 16) * 1.5;
      if (d < 3.5) tiles[y][x] = T.SEA;
      else if (d < 6) tiles[y][x] = T.SAND;
    }
  }
  // Dirt paths: from the balai to the houses and fields, so the village
  // reads as one place instead of scattered huts.
  const paths = [
    [14, 10], [14, 11], [14, 12], [13, 12], [12, 12], [11, 12],
    [15, 12], [16, 12], [14, 13], [14, 14], [15, 14], [16, 14],
    [12, 10], [11, 10], [12, 11], [16, 10], [16, 11],
  ];
  for (const [px, py] of paths) {
    if (tiles[py][px] === T.GRASS) tiles[py][px] = T.PATH;
  }
  // Forest clusters: north-east, centre-east and south.
  const forests = [[22, 3, 4], [24, 11, 3], [12, 16, 4], [7, 5, 3]];
  for (const [cx, cy, r] of forests) {
    for (let y = cy - r; y <= cy + r; y += 1) {
      for (let x = cx - r; x <= cx + r; x += 1) {
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
        if (tiles[y][x] !== T.GRASS) continue;
        const d = Math.abs(x - cx) + Math.abs(y - cy);
        if (d <= r && rng() < 0.85) tiles[y][x] = T.FOREST;
      }
    }
  }
  // Rock outcrops: north-east ridge and one south pocket.
  const rocks = [[26, 5, 2], [27, 6, 2], [17, 17, 2], [9, 13, 1]];
  for (const [cx, cy, r] of rocks) {
    for (let y = cy - r; y <= cy + r; y += 1) {
      for (let x = cx - r; x <= cx + r; x += 1) {
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
        if (tiles[y][x] !== T.GRASS) continue;
        if (Math.abs(x - cx) + Math.abs(y - cy) <= r && rng() < 0.8) tiles[y][x] = T.ROCK;
      }
    }
  }

  const world = {
    seed,
    rng,
    tiles,
    day: 1,
    time: 0, // seconds into the current day, 0..DAY_SECONDS
    speed: 1, // 0 paused, 1, 2, 3
    paused: false,
    res: { ...START_RES },
    buildings: [],
    colonists: [],
    log: [],
    event: null, // { key, name, desc, day } for today, or null
    hungryDays: 0,
    arrivals: 0,
    stats: { built: 0, harvested: 0, chopped: 0, mined: 0, fished: 0, traded: 0 },
    rain: 0, // 0..1 current rainfall (season + storm)
    elapsed: 0, // total game seconds, drives wave/particle phase
    notice: '',
    noticeT: 0,
  };
  // The town hall, pre-built at the heart of the clearing.
  placeBuilding(world, 'balai', 13, 8, true);
  // The six founders start beside it.
  for (const f of FOUNDERS) {
    world.colonists.push({
      id: colonistId += 1,
      name: f.name, job: f.job, color: f.color,
      x: (14 + int(rng, -2, 3)) * TILE + TILE / 2,
      y: (10 + int(rng, -1, 2)) * TILE + TILE / 2,
      tx: 0, ty: 0, state: 'idle', workT: 0, workNeed: 1, carry: null,
      target: null, bob: rng() * 6.28, shelter: false,
    });
  }
  addLog(world, 'Hari 1 — Enam pendiri mendarat di Teluk Senja. Bangun pondok pertama!');
  return world;
}

/** Season of a day number (1-based). */
export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length];
}

/** Part of day: 0 pagi, 1 siang, 2 sore, 3 malam. */
export function partOfDay(time) {
  const f = time / DAY_SECONDS;
  return f < 0.25 ? 0 : f < 0.5 ? 1 : f < 0.75 ? 2 : 3;
}
export const DAY_PARTS = ['Pagi', 'Siang', 'Sore', 'Malam'];

/** Current population capacity: base + pondok. */
export function popCap(world) {
  let cap = BASE_POP_CAP;
  for (const b of world.buildings) if (b.key === 'pondok' && b.built) cap += POP_PER_PONDOK;
  return cap;
}

/** Current storage capacity for each resource: base + gudang. */
export function storeCap(world) {
  let cap = BASE_STORE_CAP;
  for (const b of world.buildings) if (b.key === 'gudang' && b.built) cap += STORE_PER_GUDANG;
  return cap;
}

/** Add resource, respecting the storage cap; returns the amount actually added. */
export function addRes(world, key, n) {
  const cap = storeCap(world);
  const before = world.res[key];
  world.res[key] = clamp(world.res[key] + n, 0, cap);
  return world.res[key] - before;
}

export function addLog(world, text) {
  world.log.unshift({ day: world.day, text });
  if (world.log.length > 30) world.log.length = 30;
}

export function notice(world, text) {
  world.notice = text;
  world.noticeT = 3;
}

/** Is the 2x2 area at (gx, gy) free grass for a building? */
export function canPlace(world, key, gx, gy) {
  const def = BUILDINGS[key];
  if (!def) return 'Bangunan tidak dikenal.';
  if (gx < 0 || gy < 0 || gx + def.size > COLS || gy + def.size > ROWS) return 'Di luar peta.';
  for (let y = gy; y < gy + def.size; y += 1) {
    for (let x = gx; x < gx + def.size; x += 1) {
      // A pier may root on the beach; everything else needs open grass
      // (a dirt path counts as open ground).
      const tile = world.tiles[y][x];
      const ok = key === 'dermaga'
        ? (tile === T.GRASS || tile === T.SAND || tile === T.PATH)
        : (tile === T.GRASS || tile === T.PATH);
      if (!ok) return 'Butuh tanah yang kosong.';
    }
  }
  for (const b of world.buildings) {
    if (gx < b.gx + b.size && gx + def.size > b.gx && gy < b.gy + b.size && gy + def.size > b.gy) {
      return 'Sudah ada bangunan di sini.';
    }
  }
  if (key === 'dermaga') {
    // The beach is two tiles wide, so the sea is two tiles from the first
    // dry tile: look two tiles out, not one.
    let nearSea = false;
    for (let y = gy - 2; y <= gy + def.size + 1; y += 1) {
      for (let x = gx - 2; x <= gx + def.size + 1; x += 1) {
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS && world.tiles[y][x] === T.SEA) nearSea = true;
      }
    }
    if (!nearSea) return 'Dermaga harus di tepi laut.';
  }
  if (key === 'tambang') {
    let nearRock = false;
    for (let y = gy - 2; y <= gy + def.size + 1; y += 1) {
      for (let x = gx - 2; x <= gx + def.size + 1; x += 1) {
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS && world.tiles[y][x] === T.ROCK) nearRock = true;
      }
    }
    if (!nearRock) return 'Tambang harus dekat bebatuan.';
  }
  return null;
}

/** Place a building (costs resources unless `free`, e.g. the starting balai).
 *  Returns the building or null with a notice set. */
export function placeBuilding(world, key, gx, gy, free = false) {
  const err = canPlace(world, key, gx, gy);
  if (err) { notice(world, err); return null; }
  const def = BUILDINGS[key];
  if (!free) {
    for (const [res, cost] of Object.entries(def.cost)) {
      if (world.res[res] < cost) { notice(world, `Tidak cukup ${res === 'kayu' ? 'Kayu' : 'Batu'} untuk ${def.name}.`); return null; }
    }
    for (const [res, cost] of Object.entries(def.cost)) world.res[res] -= cost;
  }
  const b = {
    id: buildingId += 1, key, gx, gy, size: def.size,
    progress: free ? 1 : 0, built: free,
    growth: 0, // ladang: 0..1 crop growth
    planted: free && key === 'ladang',
  };
  world.buildings.push(b);
  if (!free) {
    world.stats.built += 1;
    addLog(world, `${def.name} mulai dibangun.`);
  }
  return b;
}

/** Roll today's event from the seeded rng. Called once per day rollover. */
function rollEvent(world) {
  const r = world.rng();
  const hasPier = world.buildings.some((b) => b.key === 'dermaga' && b.built);
  if (r < 0.12) {
    world.event = { key: 'badai', name: 'Badai datang!', desc: 'Angin kencang & hujan lebat. Nelayan berlindung, warga masuk pondok.' };
  } else if (r < 0.22 && hasPier) {
    world.event = { key: 'pedagang', name: 'Pedagang datang!', desc: 'Kapal dagang merapat ke dermaga dan membeli kayu.' };
    if (world.res.kayu >= 20) {
      world.res.kayu -= 20;
      world.res.emas = clamp(world.res.emas + 15, 0, storeCap(world));
      world.stats.traded += 1;
      world.event.desc = 'Kapal dagang membeli 20 Kayu → +15 Emas!';
    } else {
      world.event.desc = 'Kapal dagang merapat, tapi kayu kita kurang dari 20.';
    }
  } else if (r < 0.30) {
    world.event = { key: 'gagal', name: 'Panen gagal!', desc: 'Hama menyerang ladang — hasil panen hari ini tinggal separuh.' };
  } else {
    world.event = null;
  }
  if (world.event) addLog(world, `Hari ${world.day} — ${world.event.name} ${world.event.desc}`);
}

/** Dawn: everyone eats, seasons turn, fields grow, trees regrow, arrivals. */
function newDay(world) {
  world.day += 1;
  world.time = 0;
  // Everyone eats.
  const need = world.colonists.length * FOOD_PER_COLONIST_DAY;
  if (world.res.makanan >= need) {
    world.res.makanan -= need;
    world.hungryDays = 0;
  } else {
    world.res.makanan = 0;
    world.hungryDays += 1;
    addLog(world, `Hari ${world.day} — Makanan habis! Warga kelaparan (${world.hungryDays} hari).`);
    if (world.hungryDays >= 2 && world.colonists.length > 2) {
      const leaving = world.colonists.pop();
      addLog(world, `${leaving.name} meninggalkan koloni karena kelaparan.`);
      world.hungryDays = 0;
    }
  }
  // A newcomer arrives when there is room, food and a spare house.
  if (world.colonists.length < popCap(world) && world.res.makanan > 20 && world.arrivals < ARRIVALS.length) {
    const name = ARRIVALS[world.arrivals];
    world.arrivals += 1;
    const job = pick(world.rng, ['penebang', 'petani', 'pengumpul', 'nelayan']);
    world.colonists.push({
      id: colonistId += 1, name, job,
      color: pick(world.rng, ['#ef9a9a', '#90caf9', '#80cbc4', '#fff176', '#ce93d8', '#a5d6a7']),
      x: 15 * TILE, y: 11 * TILE, tx: 0, ty: 0, state: 'idle',
      workT: 0, workNeed: 1, carry: null, target: null, bob: world.rng() * 6.28, shelter: false,
    });
    world.res.makanan -= 5;
    addLog(world, `${name} bergabung dengan koloni sebagai ${job}!`);
  }
  // Fields grow a little overnight; trees slowly reclaim empty grass.
  const season = seasonOf(world.day);
  for (const b of world.buildings) {
    if (b.key === 'ladang' && b.built && b.planted) b.growth = clamp(b.growth + 0.15 * season.grow, 0, 1);
  }
  for (let n = 0; n < 6; n += 1) {
    const x = int(world.rng, 5, COLS - 1);
    const y = int(world.rng, 0, ROWS - 1);
    if (world.tiles[y][x] === T.GRASS && world.rng() < 0.5) world.tiles[y][x] = T.FOREST;
  }
  rollEvent(world);
}

/** Advance the simulation by dt game seconds. Called in fixed STEP chunks. */
export function stepWorld(world, dt) {
  world.elapsed += dt;
  if (world.noticeT > 0) world.noticeT -= dt;
  world.time += dt;
  if (world.time >= DAY_SECONDS) newDay(world);
  const season = seasonOf(world.day);
  const storm = world.event !== null && world.event.key === 'badai';
  world.rain = clamp((season.key === 'hujan' ? 0.45 : 0) + (storm ? 0.55 : 0), 0, 1);
  // Ladang tumbuh sepanjang hari, lebih cepat saat hujan/panen.
  for (const b of world.buildings) {
    if (b.key === 'ladang' && b.built && b.planted) {
      b.growth = clamp(b.growth + (dt / DAY_SECONDS) * 0.12 * season.grow, 0, 1);
    }
  }
}

/** Count built buildings of a key. */
export function countBuilt(world, key) {
  let n = 0;
  for (const b of world.buildings) if (b.key === key && b.built) n += 1;
  return n;
}

/** Nearest tile of a type to a point (in pixels), or null. */
export function nearestTile(world, type, px, py) {
  let best = null;
  let bestD = Infinity;
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (world.tiles[y][x] !== type) continue;
      const cx = x * TILE + TILE / 2;
      const cy = y * TILE + TILE / 2;
      const d = (cx - px) * (cx - px) + (cy - py) * (cy - py);
      if (d < bestD) { bestD = d; best = { x, y, cx, cy }; }
    }
  }
  return best;
}
