# PULAU SENJA — Koloni Pesisir

[![make.fun](https://make.fun/badge/best-colony-sim-game-20261203-0200.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200)
[![rank](https://make.fun/badge/best-colony-sim-game-20261203-0200/weni2601/pulau-senja-colony-20261203/rank.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200)
[![reward](https://make.fun/badge/best-colony-sim-game-20261203-0200/weni2601/pulau-senja-colony-20261203/reward.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200)

**Make the best colony sim game** — a top-down colony sim on a tropical bay,
built for [make.fun](https://make.fun/bounty/best-colony-sim-game-20261203-0200).

## The game

Six founders land on Teluk Senja and build a coastal settlement: huts,
fields, a mine, a pier and a warehouse, worked by named colonists — Sari
the farmer, Budi the woodcutter, Dewi the fisher, Agus the miner, Rina the
builder, Joko the gatherer. Wood, stone, food and gold flow through visible
production chains; days turn into seasons (Kemarau → Hujan → Panen); storms,
traders and failed harvests arrive; newcomers join when there are houses and
food to spare — and leave when the stores run empty.

- **Play it:** `node serve.ts`, then open http://localhost:8080
- **Controls:** click a tile to build (B opens the build menu), Space pauses,
  1/2/3 set the speed, M mutes. Everything is plain static files — no build
  step, no network, no library.
- **Files:** `game/index.html` + `game/src/` (one job per file: config,
  world, colonists, jobs, events, render, ui, input, audio, shots, main),
  `main.ts` hands the game in via the vendored `vendor/makefun-game.ts`.

Built for [make.fun — Make the best colony sim game](https://make.fun/bounty/best-colony-sim-game-20261203-0200).
