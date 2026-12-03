// Daily events: what can happen to the island, and how the rest of the game
// asks about it. The actual roll lives in world.js (it owns the seeded rng);
// this file is the catalogue the UI and the renderer read from.
export const EVENT_DEFS = {
  badai: {
    key: 'badai', icon: '⛈', name: 'Badai datang!',
    hint: 'Nelayan berlindung — memancing berhenti sampai badai reda.',
  },
  pedagang: {
    key: 'pedagang', icon: '⛵', name: 'Pedagang datang!',
    hint: 'Kapal dagang merapat ke dermaga.',
  },
  gagal: {
    key: 'gagal', icon: '🐛', name: 'Panen gagal!',
    hint: 'Hama menyerang ladang — hasil panen hari ini tinggal separuh.',
  },
};

/** Is a storm raging right now? */
export function isStorm(world) {
  return world.event !== null && world.event.key === 'badai';
}

/** Is the trader at the pier right now? */
export function isTrader(world) {
  return world.event !== null && world.event.key === 'pedagang';
}

/** One-line banner for today, or null when the day is calm. */
export function todayBanner(world) {
  if (!world.event) return null;
  return `${EVENT_DEFS[world.event.key].icon} ${world.event.name} — ${world.event.desc}`;
}
