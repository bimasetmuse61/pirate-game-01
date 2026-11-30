[![Make the best pirate game](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/c/best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/bimasetmuse61/pirate-game-01/rank.svg)](https://make.fun/c/best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/bimasetmuse61/pirate-game-01/reward.svg)](https://make.fun/c/best-pirate-game-20261130-1000)

# Saltwind Corsair

A complete, original pirate game on a charted sea, built for the
[make.fun best pirate game bounty](https://make.fun/c/best-pirate-game-20261130-1000).

Steer the sloop **Saltwind** across the Nine Isles. The wind decides how
fast your sails fill — run before it, reach across it, never sail into its
teeth. Trim your sails, fire broadsides down the cannon arc drawn on the
water, sink enemy sloops like the *Crimson Eel*, fish up treasure chests,
plunder hidden coves, and mind your crew and cargo: gold and rum weigh the
ship down, rum mends the hull, and a short-handed crew reloads slowly.

**Goal:** gather 600 gold, or sink 5 enemy ships, before the 5-minute tide turns.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` from any static server — the game loads nothing
over the network.

**Controls:** ← → steer · ↑ ↓ trim sails · Space or click: fire the broadside
toward your mouse · Q / E: port / starboard guns · R: mend hull with rum ·
P pause · M sound.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`.
- `game/index.html` + `game/src/` — the game itself, plain static files:
  `config.js` (tuning), `random.js` (seeded RNG), `world.js` (the chart:
  islands, reefs, treasure, wind, enemies), `input.js`, `audio.js`
  (synthesized sounds, no files), `render.js` (sea, ships, cannon arcs),
  `render-hud.js` (crew-and-cargo panel, wind compass, minimap, screens),
  `shots.js` (deterministic screenshot scenes), `main.js` (loop, helm,
  guns, enemy captains).
- `screenshots/` — real renders of the game's own code.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
