// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one, scaled by
// the speed setting), the renderer paints the map and the UI refreshes the
// DOM panels. Two modes: the live game, and ?shot=name&seed=N, which stages
// one screenshot scene, paints it twice and sets window.__shotReady.
import { STEP, MAP_W, MAP_H } from './config.js';
import { createWorld, stepWorld, placeBuilding } from './world.js';
import { updateColonists } from './colonists.js';
import { draw } from './render.js';
import { createUI } from './ui.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('map');
const ctx = canvas.getContext('2d');
const world = createWorld(seed);
const audio = createAudio();

let camera = { zoom: 1, cx: MAP_W / 2, cy: MAP_H / 2 };
let buildMenuOpen = true;
const view = { camera, hover: null, canPlace: false, placing: null };

// One shared set of actions: the DOM buttons, the build cards and the
// keyboard all go through these, so there is exactly one place that places
// a building or flips the speed.
const hooks = {
  selectBuild(key) {
    input.setPlacing(key);
    ui.markBuild(key);
    if (key) audio.click();
  },
  toggleBuildMenu() {
    buildMenuOpen = !buildMenuOpen;
    document.getElementById('build-menu').classList.toggle('open', buildMenuOpen);
    audio.click();
  },
  togglePause() {
    world.paused = !world.paused;
    audio.click();
  },
  setSpeed(n) {
    world.speed = n;
    world.paused = false;
    audio.click();
  },
  toggleSound() {
    const muted = audio.toggleMuted();
    document.getElementById('btn-sound').textContent = muted ? '🔇 Suara' : '🔊 Suara';
  },
  tryPlace(key, gx, gy) {
    const b = placeBuilding(world, key, gx, gy);
    if (b) {
      audio.build();
      input.setPlacing(null);
      ui.markBuild(null);
    }
  },
  onHover(hover, ok) {
    view.hover = hover;
    view.canPlace = ok;
  },
  onTileClick() {
    audio.click();
  },
};

const ui = createUI(world, hooks);
const input = createInput(canvas, world, hooks);

function paint() {
  view.placing = input.placing;
  view.camera = camera;
  draw(ctx, world, view);
  ui.refresh();
}

function runShot(name) {
  const staged = stageShot(name, world);
  camera = staged.camera;
  buildMenuOpen = staged.buildMenuOpen;
  document.getElementById('build-menu').classList.toggle('open', buildMenuOpen);
  let painted = 0;
  function frame() {
    paint();
    painted += 1;
    if (painted < 2) requestAnimationFrame(frame);
    else window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

function runGame() {
  document.getElementById('build-menu').classList.add('open');
  let accumulator = 0;
  let last = performance.now();
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (!world.paused) {
      accumulator += elapsed * world.speed;
      let guard = 0;
      while (accumulator >= STEP && guard < 600) {
        stepWorld(world, STEP);
        updateColonists(world, STEP);
        accumulator -= STEP;
        guard += 1;
      }
      if (guard >= 600) accumulator = 0;
    }
    paint();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
