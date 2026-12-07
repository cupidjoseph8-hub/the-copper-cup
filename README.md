# The Copper Cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/cupidjoseph8-hub/the-copper-cup/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/cupidjoseph8-hub/the-copper-cup/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

The Copper Cup is a complete, original six-a-side football game that runs in a desktop
browser from its own static files, with no build step and no network request. You control
Alder Rovers against Cobalt United in a two-minute match at Riverside Park: pass, sprint,
press and strike the ball into the net before the clock runs out.

Everything is drawn with the Canvas 2D API and every sound is synthesised with the Web
Audio API, so the game ships no images, fonts or audio files. The teams, kits, stadium and
competition are invented for this game.

## Run it

```sh
node serve.ts
```

Then open <http://localhost:8080>. (Any static file server pointed at `game/` works too.)

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move the player you control |
| Shift | Sprint (drains stamina) |
| Space | Pass to the best-placed teammate |
| Hold left mouse | Charge a shot, release to strike |
| Q / Tab | Switch to the next player |
| P / Esc | Pause |

The mouse sets the direction of a shot, and the dashed line shows your aim. The ball has a
height, so a hard shot rises off the grass and its shadow separates from it. Stamina limits
how long you can sprint, the opposition presses the ball, and the goalkeeper dives across
the goal.

## How it is built

The game is plain ES modules under `game/`, split by job:

- `src/main.js` — boot, the fixed-step loop and the screen states
- `src/world.js` — the match: clock, score, kickoffs, possession, goals and full time
- `src/player.js`, `src/ball.js`, `src/team.js` — the moving parts and the 2-2-1 shape
- `src/actions.js`, `src/ai.js` — passing, shooting and the computer players
- `src/render/` — the stadium, pitch, goals, players, ball, HUD and effects
- `src/shots.js` — the four staged screenshot scenes

`main.ts` (Node 22) hands the entry in: it copies `game/` and `screenshots/` to `/output`
and writes `dossier.json` with the vendored `buildDossier` library.

## Screenshots

The four screenshots under `screenshots/` are real renders of the game, captured from the
scenes the game itself stages with `?shot=cover|strike|goal|fulltime`.

## License

MIT. See `LICENSE`.
