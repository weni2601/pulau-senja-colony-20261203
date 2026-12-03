// Mouse and keyboard for the map: hover a tile, click to place the selected
// building, B toggles the build menu, Space pauses, 1/2/3 set the speed,
// Esc cancels placement, M mutes. Placement validity is checked live, so
// the ghost on the map is green where a building fits and red where it does not.
import { TILE, COLS, ROWS } from './config.js';
import { canPlace } from './world.js';

export function createInput(canvas, world, hooks) {
  let hover = null;
  let placing = null;

  function tileFromEvent(e) {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * COLS);
    const y = Math.floor(((e.clientY - r.top) / r.height) * ROWS);
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
    return { gx: x, gy: y };
  }

  canvas.addEventListener('mousemove', (e) => {
    hover = tileFromEvent(e);
    hooks.onHover(hover, placing ? canPlace(world, placing, hover?.gx ?? -1, hover?.gy ?? -1) === null : false);
  });
  canvas.addEventListener('mouseleave', () => {
    hover = null;
    hooks.onHover(null, false);
  });
  canvas.addEventListener('click', (e) => {
    const t = tileFromEvent(e);
    if (!t) return;
    if (placing) {
      hooks.tryPlace(placing, t.gx, t.gy);
      return;
    }
    hooks.onTileClick(t.gx, t.gy);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'b' || e.key === 'B') hooks.toggleBuildMenu();
    else if (e.key === ' ') { e.preventDefault(); hooks.togglePause(); }
    else if (e.key === '1') hooks.setSpeed(1);
    else if (e.key === '2') hooks.setSpeed(2);
    else if (e.key === '3') hooks.setSpeed(3);
    else if (e.key === 'Escape') { placing = null; hooks.selectBuild(null); }
    else if (e.key === 'm' || e.key === 'M') hooks.toggleSound();
  });

  return {
    get placing() { return placing; },
    setPlacing(key) { placing = key; },
    get hover() { return hover; },
  };
}
