[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/fiireblade21st/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/fiireblade21st/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# TURKEY RUN — Escape Thanksgiving

A complete, original turkey escape game that plays offline in a desktop
browser from its own static files. You are a turkey on Thanksgiving
morning. The farmer wants you for dinner. Run right through the farmyard,
the barn and the farmhouse kitchen, dodge the oven and the carving
knives, and reach the forest gate — or end up on the table.

## How to play

- The turkey runs on its own. Your job is timing: jump the fences and
  the oven, duck under the knives the farmer throws, and hide behind hay
  bales when he gets too close.
- The farmer chases from behind. Every hit lets him close in; corn
  pushes him back. If he catches you, you lose a life. Three lives.
- Collect corn (+10) and feathers (+25). Each stage you reach pays a
  +150 bonus. Distance pays +1 per metre.
- The stages get harder: the farmyard, then the barn, then the kitchen,
  where the farmer throws knives faster and they fall from above too.
- Reach 1,800 m and the forest gate: ESCAPED. Lose all three lives:
  CAUGHT.

## Controls

| Key | Action |
| --- | --- |
| Space / Up / Click | Jump (press again mid-air for a double jump) |
| Down / S | Duck — and hold it next to a hay bale to hide |
| R | Restart from an end screen |
| M | Sound on / off |

The Start and Run Again buttons are clickable with the mouse.

## How to run

No build step, no network, no install. Serve `game/` with any static
server and open `index.html`:

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080
```

Deterministic screenshot states (used for the entry's screenshots):

- `?shot=title&seed=1` — title screen
- `?shot=play&seed=1` — mid-run in the barn
- `?shot=chase&seed=1` — mid-run in the kitchen, farmer close behind
- `?shot=end&seed=1` — the escaped end screen

## How the entry is handed in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` from beside itself to the output directory
(`$MAKEFUN_OUTPUT_DIR`, default `/output`) and writes
`dossier.json` there with `buildDossier` from
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; loads `src/main.js` as a module.
- `game/src/config.js` — tuning, stages, palette, copy.
- `game/src/random.js` — seeded random (repeatable screenshots).
- `game/src/input.js` — keyboard + mouse.
- `game/src/audio.js` — synthesised WebAudio sounds and music.
- `game/src/turkey.js` — the player: run, jump, duck, hide; drawn in code.
- `game/src/farmer.js` — the chasing farmer AI: chase, search, corner.
- `game/src/world.js` — stages, obstacles (oven, knives, fences, hay),
  pickups (corn, feathers), spawning and collisions.
- `game/src/render.js` — canvas drawing: backgrounds, HUD, menus.
- `game/src/shots.js` — deterministic `?shot=` states.
- `game/src/main.js` — game loop and state machine.
- `screenshots/` — 4 PNG renders of the game's own code (1280×720).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see `LICENSE`.
---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
