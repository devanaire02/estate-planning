# Estate Planning

One page with four doors into the A.A.I. Research Intelligence estate planning tools.

**Live page:** https://devanaire02.github.io/estate-planning/

| Door | Opens | Its picture |
|---|---|---|
| What do we want, and what would we build to get there? | Estate Plan, Connected | Three goals and what they build. The links are the ones in that tool |
| What if we moved? | Estate Plan, Connected, at the state map | States with an estate tax (lines across) or an inheritance tax (lines down), and a move from Illinois to Florida |
| How does each strategy work? | Estate Tax Strategies | Slabs either side of one line |
| What does each document do? | The Estate Planning Toolbox | The filing cabinet |

Pointing at a door, or tabbing to it, plays a small preview.

## Files

- `index.html`: the words and links. `css/site.css`: the look. `css/fonts.css`: Newsreader and Archivo, built in.
- `js/app.js`: draws the four pictures. `js/lines.js` (the gold lines) is a copy from Estate Plan, Connected, and `js/slabs.js` (the slabs) is a copy from Estate Tax Strategies.
- `node tools/build.mjs` joins everything into `Estate Planning.html`, one file that opens with a double-click. The site itself has no build step.
- `node tests/check.mjs` checks the page in Chrome. Add `--url https://devanaire02.github.io/estate-planning/` to check the published one.

## What updates

- The marks on the state map come from the shared [state file](https://devanaire02.github.io/figures/states.json). A built-in list is used when it can't be reached.
- The counts on the doors (27 strategies, 15 step by step, 24 tools) are typed in. Change them if a tool grows.
