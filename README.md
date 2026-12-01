[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/zziayindu/ember-isle/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/zziayindu/ember-isle/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

# Ember Isle — a survival game

Survive on a small island: gather by day, build by dusk, keep the wolves at
bay by night. An original 2D canvas survival game, built for the
[make.fun best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200)
($100 shared by the top 50 entries).

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No network, no build step, no install.

| Key | What it does |
| --- | --- |
| WASD / Arrows | Move |
| SPACE | Gather a nearby tree, rock, bush or grass — or swing your spear |
| E | Eat a berry or cooked meat (rest at a lean-to after dusk to sleep till dawn) |
| C | Cook raw meat at a campfire |
| B then 1 / 2 / 3 | Build a campfire / palisade / lean-to |
| T | Craft a torch (2 wood + 1 fiber) |
| M | Mute · P Pause · R Restart after game over |

## The loop

- **Day** — chop wood, mine stone, pick berries, pull fiber. Hunger drains
  the whole time; eat to stay fed.
- **Dusk** — spend what you gathered: a campfire for light, cooking and
  safety, palisades to block wolves, a lean-to to sleep through the night.
- **Night** — wolves hunt. They keep out of campfire light, so stay near the
  fire, fight back with the spear, or sleep in the lean-to till dawn.
- **Score** — days survived, things gathered and built, wolves slain.

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` (Node 22, standard library only).
- `game/` — the game as static files: `index.html` plus `src/` (config,
  world simulation, renderer, input, sound, screenshot staging).
- `screenshots/` — four real renders of the game's own code: title, midday
  gathering, night with wolves closing in, and a day-2 camp.
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `serve.ts` — a tiny static server for local play-testing.

## License

MIT — see `LICENSE`.
