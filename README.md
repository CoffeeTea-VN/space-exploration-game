# space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/CoffeeTea-VN/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/CoffeeTea-VN/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlight Survey — a complete, original space exploration game that plays offline in a desktop browser from static files. Fly the survey vessel SS Lumen across the Aurelia Reach: scan all eight worlds, harvest titanium, helium-3, xenocrystal and water ice, investigate drifting anomalies, and make it home to Meridian Station before your fuel runs dry.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` directly in desktop Chrome. No build step, no network: every file the game loads lives under `game/`.

## How to play

- **W / ↑** thrust (burns fuel) · **A D / ← →** steer · **S / ↓** brake
- **E** scan a nearby world · **F** (hold) harvest a surveyed world
- **Click a world** to set the autopilot · **P** pause · **M** sound · **R** restart
- Mission: survey all 8 worlds, collect 500 units of resources, return to Meridian Station. Refuel and repair by docking at the station; anomalies (a derelict ship, a comet, a silent monolith) pay the best rewards. Watch the asteroid belt — it bites.

## Layout

- `game/` — the playable game (`index.html`, `css/`, `src/` split by job: world, ship, scan, render, hud, audio, input, shots, state)
- `screenshots/` — 4 real renders of the game in a browser (cover first)
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=4afrkc9z&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
