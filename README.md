# When the Mountain Calls — ASCII Roguelike

An entry for the make.fun competition **When the Mountain Calls: The ASCII Roguelike**
(`u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890`): an original desktop
browser roguelike drawn in ASCII.

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/ZKCLJW/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/ZKCLJW/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

One adventurer (`@`) crosses a seeded mountain pass of nine connected regions, one
keyboard turn at a time. Each seed sets exactly one quest — recover a relic, break a
curse, or drive out a beast. A true clue in region 3 names the gear that gates the
danger in region 9; lantern, crampons and quest gear found along the way reshape
every decision. Ordinary encounters offer a real choice: strike, brace, throw a
ration, use a gear trick, or flee — none of them free. Finish the quest and the pass
changes behind you (avalanche, washed-out scree, enraged beasts) for the walk home.
Death ends the run; the outcome is reported either way.

## Play

Serve `game/` with any static HTTP server and open `game/index.html` in desktop
Chrome (no network requests, no build step, no libraries). Keys: arrows / WASD /
HJKL to move, `1`–`4` and `F` in encounters, `N` new seed, `R` restart. Add
`?seed=123` to replay a specific pass.

## Layout

- `game/src/rng.js` — seeded randomness
- `game/src/world.js` — nine-region pass generation, quests, gear placement
- `game/src/game.js` — turns, encounters, gear-gated danger, the changed pass
- `game/src/render.js` — ASCII map and readable panels
- `game/src/main.js` — input and screenshot states
- `main.ts` — hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)

Credits: all ASCII art and code original to this entry; no external asset packs used.
MIT licensed.
