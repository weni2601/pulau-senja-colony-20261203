// The four screenshot scenes behind ?shot=cover|kerja|badai|peta (with
// &seed=N). Each one stages the real game — a fresh island, then the same
// founder settlement a player could have built by day 12 — and steps the
// simulation forward a few seconds, so colonists are mid-walk and mid-work
// when the frame is painted. The same seed always gives the same frame:
// no clock, no unseeded random, nothing the player could not reach.
import { TILE, STEP } from './config.js';
import { placeBuilding, stepWorld, addLog } from './world.js';
import { updateColonists } from './colonists.js';

/** Build the founder settlement on a fresh world: balai plus pondok, ladang,
//  tambang, dermaga and gudang placed with the same rules a player uses,
//  then stock the stores to plausible day-12 amounts. */
function founderSettlement(world) {
  const put = (key, gx, gy) => placeBuilding(world, key, gx, gy, true);
  put('pondok', 10, 6);
  put('pondok', 16, 6);
  put('pondok', 10, 10);
  put('ladang', 17, 12);
  put('ladang', 20, 14);
  put('tambang', 28, 8);
  put('dermaga', 4, 17);
  put('gudang', 15, 13);
  // The fields are planted and half grown; the pier faces the bay.
  for (const b of world.buildings) {
    if (b.key === 'ladang') { b.planted = true; b.growth = 0.55; }
  }
  world.res = { kayu: 128, batu: 64, makanan: 96, emas: 28 };
  // Two newcomers have already joined by day 12.
  world.colonists.push(
    { id: 101, name: 'Putri', job: 'petani', color: '#ef9a9a', x: 18 * TILE, y: 13 * TILE, tx: 0, ty: 0, state: 'idle', workT: 0, workNeed: 1, carry: null, target: null, bob: 1.2, shelter: false },
    { id: 102, name: 'Andi', job: 'penebang', color: '#90caf9', x: 22 * TILE, y: 5 * TILE, tx: 0, ty: 0, state: 'idle', workT: 0, workNeed: 1, carry: null, target: null, bob: 3.1, shelter: false },
  );
}

/** Step the live simulation forward `seconds` of game time. */
function fastForward(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, STEP);
    updateColonists(world, STEP);
  }
}

/**
 * Stage a named scene on `world` (fresh) and return what the page should
 * show: the camera, whether the build menu starts open, and the day/season
 * already set on the world. Any unknown name stages the cover.
 */
export function stageShot(name, world) {
  founderSettlement(world);
  if (name === 'kerja') {
    // Close-up: midday, harvest season, camera on the fields where Sari
    // harvests and Budi chops at the forest edge.
    world.day = 23;
    world.time = 14;
    world.event = null;
    addLog(world, 'Hari 23 — Panen raya! Ladang siap dipanen, lumbung terisi.');
    fastForward(world, 9);
    return { camera: { zoom: 1.7, cx: 600, cy: 400 }, buildMenuOpen: false };
  }
  if (name === 'badai') {
    // Storm night in the rain season: lamps on, rain falling, the fisher
    // sheltering, the storm banner up.
    world.day = 15;
    world.time = 52;
    world.event = { key: 'badai', name: 'Badai datang!', desc: 'Angin kencang & hujan lebat. Nelayan berlindung, warga masuk pondok.' };
    addLog(world, 'Hari 15 — Badai datang! Semua warga berlindung di pondok.');
    fastForward(world, 6);
    return { camera: { zoom: 1, cx: 480, cy: 320 }, buildMenuOpen: false };
  }
  if (name === 'peta') {
    // Full island at dawn, harvest season: every zone visible at once.
    world.day = 25;
    world.time = 4;
    world.event = null;
    addLog(world, 'Hari 25 — Pagi yang cerah. Koloni bangun sebelum matahari terbit.');
    fastForward(world, 7);
    return { camera: { zoom: 1, cx: 480, cy: 320 }, buildMenuOpen: false };
  }
  // Cover: busy midday in harvest season, build menu open over the map.
  world.day = 22;
  world.time = 20;
  world.event = null;
  addLog(world, 'Hari 22 — Musim Panen! Delapan warga bekerja, lumbung penuh.');
  fastForward(world, 8);
  return { camera: { zoom: 1, cx: 480, cy: 320 }, buildMenuOpen: true };
}
