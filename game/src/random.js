// Deterministic randomness: one small seeded generator, used for terrain,
// events and every idle choice, so the same seed always builds the same
// island and the same days. Nothing here reads the clock or Math.random.

/** mulberry32: a tiny fast seeded PRNG with a 32-bit state. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from rng. */
export function int(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One element of arr, uniformly. */
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

/** A stable 0..1 hash for a tile (x, y) under a seed: per-tile decoration
 *  that never changes between frames or runs. */
export function hash2(x, y, seed) {
  let h = (seed ^ Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Clamp v into [min, max]. */
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

/** Distance between two points. */
export function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
