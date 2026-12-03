// Every tuning number, colour and definition in one place, so the rest of the
// game never hard-codes a size, cost or name. The play area is a fixed
// 1280x720 logical page: a 64 px HUD on top, a 960x640 map, a 320 px side
// panel, and a 16 px hint bar at the bottom. The map is a 30x20 grid of
// 32 px tiles; one game day lasts 60 seconds at speed 1x.
export const TILE = 32;
export const COLS = 30;
export const ROWS = 20;
export const MAP_W = COLS * TILE; // 960
export const MAP_H = ROWS * TILE; // 640
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HUD_H = 64;
export const PANEL_W = 320;
export const BAR_H = 16;

/** Fixed simulation step, seconds: 60 updates a second whatever the display. */
export const STEP = 1 / 60;
/** Game seconds in one day at speed 1x. */
export const DAY_SECONDS = 60;
/** Days in one season. */
export const SEASON_DAYS = 10;
/** How fast a colonist walks, pixels per game second. */
export const WALK_SPEED = 46;

export const SEASONS = [
  { key: 'kemarau', name: 'Kemarau', tint: '#ffd98a', grow: 0.7, desc: 'Panas terik, ladang tumbuh lambat' },
  { key: 'hujan', name: 'Hujan', tint: '#9fc4e8', grow: 1.4, desc: 'Hujan deras, ladang tumbuh cepat' },
  { key: 'panen', name: 'Panen', tint: '#ffb347', grow: 1.0, desc: 'Musim panen, hasil ladang melimpah' },
];

/** Buildings. size is in tiles (all 2x2). cost is paid on placement. */
export const BUILDINGS = {
  balai:   { key: 'balai',   name: 'Balai Desa',  icon: '🏛', cost: {},                 size: 2, desc: 'Pusat koloni. Tempat warga berkumpul & menyimpan hasil.' },
  pondok:  { key: 'pondok',  name: 'Pondok',      icon: '🛖', cost: { kayu: 20 },       size: 2, desc: 'Rumah warga. +4 kapasitas penduduk.' },
  ladang:  { key: 'ladang',  name: 'Ladang',      icon: '🌾', cost: { kayu: 15, batu: 5 }, size: 2, desc: 'Ditanami & dipanen petani. Sumber Makanan.' },
  tambang: { key: 'tambang', name: 'Tambang',     icon: '⛏', cost: { kayu: 25, batu: 15 }, size: 2, desc: 'Digali penambang. Sumber Batu. Bangun dekat bebatuan.' },
  dermaga: { key: 'dermaga', name: 'Dermaga',     icon: '🎣', cost: { kayu: 30 },       size: 2, desc: 'Nelayan memancing dari sini. Harus di tepi laut.' },
  gudang:  { key: 'gudang',  name: 'Gudang',      icon: '📦', cost: { kayu: 30, batu: 10 }, size: 2, desc: 'Penyimpanan besar. +300 kapasitas semua resource.' },
};

/** Jobs a colonist can hold. icon is drawn on the map, colour on the name tag. */
export const JOBS = {
  penebang:  { key: 'penebang',  name: 'Penebang',  icon: '🪓', color: '#8d6e63' },
  petani:    { key: 'petani',    name: 'Petani',    icon: '🌾', color: '#7cb342' },
  nelayan:   { key: 'nelayan',   name: 'Nelayan',   icon: '🎣', color: '#42a5f5' },
  penambang: { key: 'penambang', name: 'Penambang', icon: '⛏', color: '#78909c' },
  pembangun: { key: 'pembangun', name: 'Pembangun', icon: '🔨', color: '#ffa726' },
  pengumpul: { key: 'pengumpul', name: 'Pengumpul', icon: '🧺', color: '#ab47bc' },
};

/** The six founders, in the order they arrive. */
export const FOUNDERS = [
  { name: 'Sari',  job: 'petani',    color: '#e57373' },
  { name: 'Budi',  job: 'penebang',  color: '#64b5f6' },
  { name: 'Dewi',  job: 'nelayan',   color: '#4db6ac' },
  { name: 'Agus',  job: 'penambang', color: '#a1887f' },
  { name: 'Rina',  job: 'pembangun', color: '#ffb74d' },
  { name: 'Joko',  job: 'pengumpul', color: '#ba68c8' },
];

/** Later arrivals, in order, when houses and food allow it. */
export const ARRIVALS = ['Putri', 'Andi', 'Maya', 'Dedi', 'Lestari', 'Fajar', 'Nina', 'Eko', 'Wulan', 'Tono'];

export const RESOURCES = [
  { key: 'kayu',    name: 'Kayu',    icon: '🪵' },
  { key: 'batu',    name: 'Batu',    icon: '🪨' },
  { key: 'makanan', name: 'Makanan', icon: '🌽' },
  { key: 'emas',    name: 'Emas',    icon: '🪙' },
];

export const START_RES = { kayu: 60, batu: 30, makanan: 40, emas: 10 };
export const BASE_POP_CAP = 6;
export const POP_PER_PONDOK = 4;
export const BASE_STORE_CAP = 200;
export const STORE_PER_GUDANG = 300;
export const FOOD_PER_COLONIST_DAY = 1;

export const PALETTE = {
  hud: '#1d2b36',
  hudEdge: '#0f181f',
  panel: '#f4ead8',
  panelEdge: '#c9b48a',
  ink: '#22303a',
  muted: '#6b7a86',
  sea: '#2e7f9e',
  seaDeep: '#1f5f7d',
  sand: '#e8d29a',
  grass: '#7fae5a',
  grassDark: '#6d9c4c',
  forest: '#3e7d44',
  rock: '#8d99a5',
  wood: '#8d6e63',
  gold: '#f2c94c',
  accent: '#ff8c42',
  teal: '#2a9d8f',
  danger: '#e5534b',
  ok: '#43a047',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
