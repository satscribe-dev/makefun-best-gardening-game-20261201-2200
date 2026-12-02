# GOLDENROW GARDEN

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/satscribe-dev/makefun-best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/satscribe-dev/makefun-best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original gardening sim for the [best-gardening-game-20261201-2200 bounty](https://make.fun/bounty/best-gardening-game-20261201-2200): till six beds, plant, water, tend, and harvest across four seasons — where rain waters for free, the market shifts every day, and planting in season pays double.

## How to play

Open `game/index.html` in a desktop browser — no build step, no network, everything is static files.

| Input | Action |
|---|---|
| Mouse click on a bed | Use the selected tool |
| Keys 1–6 | Hoe · Seeds · Watering Can · Trowel · Bug Net · Basket |
| Q | Cycle selected seed |
| B | Shop (seeds & upgrades) |
| Click well / R | Refill the watering can |
| Enter | End the day (crops grow, weather & market roll) |
| P / Esc | Pause |
| M | Mute |

## The loop, in ten seconds

- **7 crops, 7 schedules.** Radish pays in 1 day; pumpkin takes 4 days and pays 80 coins. Planting a crop in its favored season doubles the harvest; planting out of season never earns the bonus.
- **Water is a resource.** Soil moisture carries between days. Rain waters everything for free; a heatwave drains beds twice as fast; a dry bed stops growing.
- **Tend the garden.** Weeds choke growth and aphids eat it — pull weeds with the trowel, clear pests with the net. Fertilizer grows +1/day extra; sprinklers auto-water a bed each morning.
- **The market moves.** Every crop's price is re-rolled daily (x0.70–x1.40). Harvest into the basket, sell a single crop or sell all — timing the sale is half the game.
- **A quest every day.** Harvest N crops, earn N coins — finish it for a coin bonus.
- **Seasons turn.** 7 days per season; winter growth is halved, so autumn planting is a real decision. Each season ends with a recap card.

## Files

- `game/src/config.js` — crops, seasons, tools, prices, layout
- `game/src/game.js` — simulation: beds, days, weather, market, shop
- `game/src/render.js` — all drawing: garden, plants, HUD, menus
- `game/src/shots.js` — the four staged screenshots (`?shot=`)
- `game/src/audio.js` — WebAudio synth SFX, no files
- `game/src/input.js` — mouse + keyboard
- `game/src/random.js` — seeded RNG
- `main.ts` — builds `dossier.json` with the vendored make.fun library
