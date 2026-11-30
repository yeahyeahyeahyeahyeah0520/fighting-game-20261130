# Ember & Tide — Duel at Sunset Dojo

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yeahyeahyeahyeahyeah0520/fighting-game-20261130/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yeahyeahyeahyeahyeah0520/fighting-game-20261130/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game that plays offline in a desktop browser.
Two fighters, one screen, no network, no downloads.

**EMBER** (the Flame Dancer) against **TIDE** (the Still Water) at Sunset Dojo:
health bars, a 60-second timer, best of 3 rounds, and a round that ends with
a winner. Punch fast, kick far, block to survive, and spend meter on a
fireball or an ice shard.

## How to play

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts
# game/ is on http://localhost:8080
```

| | Player 1 — Ember | Player 2 — Tide |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Punch | F | , |
| Kick | G | . |
| Special | H | / |

Enter starts the match, R rematches after it ends, M mutes the sound.

## What is in here

- `game/` — the playable game as static files (HTML5 Canvas, plain JavaScript,
  no libraries, no network requests). `game/src/` splits it by job: config,
  input, fighter, render, audio, shots, main.
- `screenshots/` — 4 real renders of the game's own code: title, mid-fight,
  special clash, and the K.O.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the output
  and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — copied unchanged from the competition kit.
- `shots.json` — the four screenshot poses (`?shot=start|play|special|end`).

## Entry

Built for [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards
