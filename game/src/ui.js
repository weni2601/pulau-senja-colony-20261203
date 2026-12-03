// The DOM around the canvas: the top HUD (day/season, resources, speed),
// the build menu floating over the map, the colonist panel, the event log
// and the banner. It only reads the world and writes text/classes — all
// simulation stays in world.js.
import { BUILDINGS, JOBS, RESOURCES, SEASONS } from './config.js';
import { seasonOf, partOfDay, popCap, storeCap, countBuilt, DAY_PARTS } from './world.js';
import { statusText } from './colonists.js';
import { todayBanner } from './events.js';

export function createUI(world, hooks) {
  const $ = (id) => document.getElementById(id);
  const els = {
    day: $('hud-day'), season: $('hud-season'), clock: $('hud-clock'),
    res: {}, pop: $('hud-pop'),
    banner: $('banner'), log: $('event-log'), colonists: $('colonist-list'),
    buildMenu: $('build-menu'), buildCards: $('build-cards'),
    notice: $('notice'), speed: [...document.querySelectorAll('[data-speed]')],
    pause: $('btn-pause'), sound: $('btn-sound'),
  };
  for (const r of RESOURCES) els.res[r.key] = $(`res-${r.key}`);

  // Build menu cards, one per buildable building.
  for (const key of ['pondok', 'ladang', 'tambang', 'dermaga', 'gudang']) {
    const def = BUILDINGS[key];
    const card = document.createElement('button');
    card.className = 'build-card';
    card.dataset.build = key;
    const cost = Object.entries(def.cost).map(([k, v]) => `${v} ${k === 'kayu' ? '🪵' : '🪨'}`).join(' + ') || 'Gratis';
    card.innerHTML = `<span class="bc-icon">${def.icon}</span><span class="bc-name">${def.name}</span><span class="bc-cost">${cost}</span><span class="bc-desc">${def.desc}</span>`;
    card.addEventListener('click', () => hooks.selectBuild(key));
    els.buildCards.appendChild(card);
  }
  document.getElementById('btn-build').addEventListener('click', () => hooks.toggleBuildMenu());
  document.getElementById('btn-close-menu').addEventListener('click', () => hooks.toggleBuildMenu());
  els.pause.addEventListener('click', () => hooks.togglePause());
  els.sound.addEventListener('click', () => hooks.toggleSound());
  for (const b of els.speed) b.addEventListener('click', () => hooks.setSpeed(Number(b.dataset.speed)));

  return { els, refresh: () => refresh(world, els), markBuild: (key) => markBuild(els, key) };
}

function refresh(world, els) {
  const season = seasonOf(world.day);
  els.day.textContent = `Hari ${world.day}`;
  els.season.textContent = `Musim ${season.name}`;
  els.clock.textContent = DAY_PARTS[partOfDay(world.time)];
  els.season.style.background = season.key === 'hujan' ? '#5b8db8' : season.key === 'panen' ? '#d98a1f' : '#c96f2e';
  for (const r of RESOURCES) {
    const el = els.res[r.key];
    if (el) el.textContent = String(world.res[r.key]);
  }
  els.pop.textContent = `${world.colonists.length}/${popCap(world)}`;
  const cap = storeCap(world);
  for (const r of RESOURCES) {
    const el = els.res[r.key];
    if (el) el.classList.toggle('full', world.res[r.key] >= cap);
  }
  // Speed buttons.
  for (const b of els.speed) b.classList.toggle('on', !world.paused && world.speed === Number(b.dataset.speed));
  document.getElementById('btn-pause').textContent = world.paused ? '▶ Lanjut' : '⏸ Jeda';
  // Banner: today's event, or the season note.
  const banner = todayBanner(world);
  els.banner.textContent = banner ?? `${season.name}: ${season.desc}`;
  els.banner.classList.toggle('storm', world.event !== null && world.event.key === 'badai');
  // Notice (placement errors etc.): fully hidden when empty, so it never
  // paints an empty red bar — and never fades mid-screenshot.
  els.notice.textContent = world.noticeT > 0 ? world.notice : '';
  els.notice.style.display = world.noticeT > 0 ? 'block' : 'none';
  // Colonist panel: two lines per colonist (name + job, then status), so
  // nothing is ever clipped at the panel's right edge.
  const list = world.colonists.map((c) => {
    const job = JOBS[c.job];
    return `<div class="colonist"><div class="c-line"><span class="c-dot" style="background:${c.color}"></span><b>${c.name}</b><span class="c-job">${job.icon} ${job.name}</span></div><div class="c-state">${statusText(c)}</div></div>`;
  }).join('');
  const built = Object.keys(BUILDINGS).filter((k) => k !== 'balai').map((k) => `${BUILDINGS[k].name} ${countBuilt(world, k)}`).join(' · ');
  els.colonists.innerHTML = list + `<div class="c-summary">Bangunan: ${built || '—'}</div>`;
  // Event log.
  els.log.innerHTML = world.log.slice(0, 6).map((e) => `<div><b>H${e.day}</b> ${e.text}</div>`).join('');
}

function markBuild(els, key) {
  for (const card of els.buildCards.querySelectorAll('.build-card')) {
    card.classList.toggle('selected', card.dataset.build === key);
  }
}
