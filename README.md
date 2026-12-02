# Mosslight Hollow

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ariaeren/makefun-best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ariaeren/makefun-best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A 21-day gardening game in twelve beds, played in a desktop browser with keyboard and mouse.
Sow six crops, carry water in a six-can, read the daily market, keep each bed's soil rich, and
bring the harvest to the Harvest Moon Festival before the season closes.

![Mosslight Hollow cover](screenshots/1-cover.jpg)

## Play

Open `game/index.html` in a desktop browser (Chrome or Firefox). No build step and no network
requests: the page loads only its own `game/src` modules.

- `1`–`6` choose a seed packet, click a bed to sow
- click a thirsty crop to water it, or press `W` over the hovered bed
- click a ripe crop to cut it into the harvest crate; `H` also cuts
- `R` fills the can at the well for 2 coins, `E` ends the day, `N` opens the field notes
- the night card closes with a click (or `E`), and a new morning turns the market over

## How it is made

The game is a small, hand-written canvas game with one job per file:

| file | job |
| --- | --- |
| `game/src/config.js` | crops, beds, palette, season constants |
| `game/src/season.js` | seeded weather, daily demand, prices, festival scoring |
| `game/src/state.js` | the run's state and its restart |
| `game/src/growth.js` | the overnight growth and soil rules |
| `game/src/actions.js` | sow, water, cut, refill, choose packet |
| `game/src/plants.js` | the five-stage plant art and crop tokens |
| `game/src/render.js` | the whole 1280×720 frame, HUD and overlays |
| `game/src/ui.js` | hit testing for beds, packets, buttons and market rows |
| `game/src/audio.js` | the small WebAudio sound set |
| `game/src/shots.js` | the four deterministic screenshot scenes |
| `game/src/main.js` | the loop and the input |

`main.ts` is the hand-in: it copies `game/` and `screenshots/` into the output folder and writes
`dossier.json` with the kit's `buildDossier` for make.fun.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The screenshots under `screenshots/` are real renders of this game's own code, taken with a
headless browser against the static page.

Entered in [make.fun's Make the best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

## Screenshots

- `screenshots/1-cover.jpg` — day 16 of Emberfall: twelve beds in mixed growth, the watering can
  pouring on a thirsty tomato, the seed packets and harvest crate in the bar below, the market and
  festival panels on the right.
- `screenshots/2-stages.jpg` — one carrot row cut open: seed, sprout, leaf, flower and ripe beds
  side by side, each labelled, with the almanac's entry for the crop.
- `screenshots/3-morning.jpg` — day 5, every bed planted and still young, the can over a sprout.
- `screenshots/4-festival.jpg` — the season's last dusk: the Harvest Moon Festival tally and the
  hollow's score.

All four are 1280×720 JPEG renders of the game itself, taken with a headless browser.
