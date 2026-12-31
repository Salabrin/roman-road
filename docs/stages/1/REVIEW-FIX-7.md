# Review of stage 1, fix round 7, by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `602ecdd` against [FIX-7](FIX-7.md). The published build shows stamp **Stage 1 · 09 · 602ecdd**; the builder's checks ran on `53efe9c`, and only the results changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the builder's results against the fix note.
- Ran on Node 22.24 from a clean install: `npm test` 37/37, `npm run bot` printed `449 orders sent, 68.64 simulated seconds per tile, 10 tiles finished, 70.44 seconds walking with stone`, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- The rules import no engine or browser code. The built files hold no WebAssembly and no sound files. STATUS, DECISIONS, DESIGN and ROADMAP on the branch equal `main`.
- Republished the built files to the play link in STATUS.

## Against the fix note

All changes are reported and tested. Five outcrops, one per eight tiles, hold 29 to 38 stones on the checked seed; each is about 2.5 m across, solid to the player, and the pick works through loose stones. Dug tiles give one to four stones, evenly over 4,000 sampled tiles. Six seeds hold 264 to 275 stones and stone is always within four tiles ahead. Work is free: each paving place checks its own depth and firmness, the spade glances off plants, the rammer knocks on stones, and an unready place refuses a stone with a kick of soil and no words.

The director's two answers to the builder are in: any aim at a paving place in reach is an offer and a refusal keeps the stone in hand; the 92% clean-up leaves ground under a plant or stone alone until it is cleared.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | The automated pace rose from 55.17 to 68.64 s per tile. Walking with a stone is only 7 s of that per tile, because an outcrop throws its stones along the road at 4.9 m/s and many land near where they are needed. The rest is more mining. | Ask at play whether the stone work is now too much of each tile. |
| 2 | Stones shed at 4.9 m/s is the builder's answer to "spread out, not heap at the face". It may look like the rock is firing stones. | Ask at play. |
| 3 | The builder removed the next-job part of the first-tile line ("Now ram"), since there is no fixed next job. Not in the note; it follows from D40. | Accept. |
| 4 | Ramming undug ground presses it down a little without it counting as dug. | Accept; say if it looks wrong. |
| 5 | The outcrop blocks the player with a circle, so a small gap can show at its facets. | Stand-in art; carry. |
| 6 | Speed with every outcrop mined: 17.2 ms median, 22.9 ms slow end, one frame at 33.9 ms, on the builder's machine. | Carry; check again when workers arrive. |

## Not checked

- I did not look at this build running, and did not hear it. Nobody but the director has seen it in the real play page.
- The line shown after 40 tiles has still not been seen in a browser.
- Human pace and feel. That is the fun question.
