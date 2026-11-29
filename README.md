# Ember & Tide — Lantern Duel

[![Competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/diboyy/best-two-player-fighting-game-20261129-1200-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/diboyy/best-two-player-fighting-game-20261129-1200-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [best two-player fighting game bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): **Pip the Ember Imp** vs **Brine the Tide Golem**, duelling on a lantern-lit pier at night. Best of 3 rounds, 60-second timer, first to 2 round wins takes the duel.

## How to play

Open `game/index.html` in desktop Chrome — no build step, no network, everything is static files under `game/`.

- **Player 1 (Pip, ember/orange):** A/D move · W jump · S block/crouch · F jab · G heavy · V sweep · U uppercut · H Emberbolt (needs half a meter)
- **Player 2 (Brine, tide/teal):** ←/→ move · ↑ jump · ↓ block · , jab · . heavy · M sweep · ' uppercut · / Tidal Wave (needs half a meter)
- **Menu:** 1 = vs CPU · 2 = two players · R = rematch · M = mute

## What's in the fight

- Five moves per fighter with distinct reach and recovery: a fast jab, a slow heavy, a low sweep that beats a standing block, a launching uppercut, and a meter-cost projectile.
- Blocking by holding away from your foe (or down for a low block), with chip damage only — a sweep must be blocked low.
- Meter that fills as you fight and deal damage; a full half-bar buys your special.
- Hit-stop freeze frames, hit sparks, screen shake, KO slow-motion, round and match banners.
- A CPU opponent for solo play, and a title screen with the full control list.

## Layout

- `game/index.html` — the page; `game/css/style.css` — page chrome
- `game/js/main.js` — boot and 60fps loop; `game/js/engine.js` — combat rules, rounds, timer
- `game/js/fighters.js` — the two fighters and the move table; `game/js/input.js` — two-player keyboard
- `game/js/render.js` — stage, fighters, HUD; `game/js/particles.js` — sparks and embers
- `game/js/audio.js` — synthesised sound effects (WebAudio, no files); `game/js/cpu.js` — CPU opponent
- `game/js/shots.js` — deterministic screenshot scenes (`?shot=cover|special|ko|title`)
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
