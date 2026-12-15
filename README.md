# lentera-cove-spot-the-difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/besan11/lentera-cove-spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/besan11/lentera-cove-spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Lentera Cove** — a spot-the-difference game in a lantern-lit harbour town.
Two near-identical painted pictures sit side by side: the original cove and
the same cove with small lies planted in it — a flag changed colour, the pier
cat vanished, the fish sign misspelled. Click a lie in either picture; a
numbered marker blooms on both, the "still hiding" counter drops, and the
streak multiplier climbs. Three levels (Harbor Dusk, Market Noon, Lantern
Night) rotate fifteen hand-planted differences, and three difficulties ask
for 8, 12 or all 15 of them. Wrong clicks cost time, hints make a lantern
flicker over the hiding place, and a zoom lens lets you inspect the brushwork.
Keyboard ring, pause, restart and synthesized sound are all in. The whole
scene is procedural canvas vector art — no images, no network requests, just
static files.

## Run it

```sh
python3 -m http.server 8000 --directory game
# then open http://localhost:8000 in a desktop browser
```

Or hand it in the make.fun way: `node main.ts` copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

## How it is built

- `game/src/painter.js` — one procedural harbour scene, drawn twice; the
  right panel is the same painter with a set of difference ids applied.
- `game/src/levels.js` — the fifteen differences, three level palettes,
  three difficulties.
- `game/src/game.js` — rules, timer, streaks, hints, zoom lens, markers.
- `game/src/audio.js` — WebAudio oscillator sound effects, no audio files.
- `main.ts` — copies the game and screenshots out and builds the dossier
  with the kit's `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=jpgk45b3&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
