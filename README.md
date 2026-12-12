# LANTERNFALL — the Sunken Archive

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/toodee06/lanternfall-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/toodee06/lanternfall-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Entered in the make.fun bounty [Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

A complete roguelike deckbuilder that plays offline in a desktop browser from
its own static files. You are **Wren, keeper of the last dry lantern**,
descending a flooded archive of living pages, ink eels and one very possessive
Curator. Build your deck room by room; the road ends at the Curator's Vault.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Any static file server pointed at `game/` works too. No network, no build
step, no assets to load — every sprite is inline SVG, every sound is a
WebAudio oscillator, the backdrop is a canvas painting.

- `?seed=anything` replays an exact descent (map, shuffles, rewards, intents).
- `?shot=combat|map|reward|boss` stages the deterministic screenshot scenes.

## The game

- **Map of rooms that ends a run** — 8 branching depths of battles, elite
  guardians, dry alcoves (rest or upgrade), the Tide Trader (buy cards,
  relics, potions, pulp a page), strange reading rooms (events), then the boss.
- **Card combat** — 3 Flame (energy) a turn, draw 5, a hand you fan and play
  by mouse or keys `1`–`9`, `E` to end the turn. Draw / discard / exhaust
  piles are always on screen with counts.
- **Enemies with intents** — every enemy telegraphs its next move (attack
  numbers, Ward, buffs, hexes) above its head, and keeps the promise.
- **Status effects that combine** — Burn ticks down, Soak makes hits land half
  again as hard, Dim weakens attacks, Ward absorbs, Strength stacks, Powers
  persist. Soak + Flare Arc, Kindle + Slow Burn, Dim the big hit, Ward the rest.
- **Deckbuilding** — 32 cards (starter / common / uncommon / rare, every one
  upgradeable), choose 1 of 3 after each fight, 9 relics, 4 potions, gold,
  card removal, run statistics on the victory and defeat screens.
- **9 enemy types + the Flooded Curator**, who enrages at half health.

## Controls

| Input | Action |
|---|---|
| Click card, then enemy | Play a targeted card |
| `1`–`9` | Play / select a card, then pick a target |
| `E` or Space | End turn |
| `D` | View your deck |
| `M` | View the map |
| `N` | Mute / unmute |
| `Esc` | Cancel targeting / close overlay |

## Structure

The rules are pure logic with no DOM, so the shipped game is the tested game:

- `game/src/engine.js` — run, map generation, combat, rewards, shop, events
- `game/src/cards.js` — the card pool, relics, potions (card text is generated
  from the same numbers the engine applies)
- `game/src/enemies.js` — enemy intent machines and intent text
- `game/src/rng.js` — seedable RNG driving the whole run
- `game/src/ui.js` — DOM rendering, input, floaters, canvas backdrop
- `game/src/art.js` — every sprite and icon as inline SVG shapes
- `game/src/audio.js` — synthesized sound effects and ambience
- `game/src/shots.js` — deterministic `?shot=` screenshot scenes
- `game/src/main.js` — boot; `game/index.html` + `game/src/style.css` — shell
- `tools/simulate.mjs` — a greedy bot that plays full runs headlessly for
  balance: `node tools/simulate.mjs 500` (measured 27.6% wins over 500 runs,
  average depth 7.14 of 9; a human reading intents should do better)
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via
  `vendor/makefun-game.ts`
- `serve.ts` — tiny local static server for `game/`

## License

MIT — see `LICENSE`.
