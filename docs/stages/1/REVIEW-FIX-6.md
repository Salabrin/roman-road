# Review of stage 1, fix round 6, by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `743bdf9` against [FIX-6](FIX-6.md). The published build shows stamp **Stage 1 · 08 · 743bdf9**; the builder's checks ran on `df81d23`, and only the results changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the builder's results against the fix note.
- Ran on Node 22.24 from a clean install: `npm test` 30/30, `npm run bot` printed `439 orders sent, 55.17 simulated seconds per tile, 10 tiles finished`, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- The rules import no engine or browser code. The built files hold no WebAssembly and no sound files. STATUS, DECISIONS, DESIGN and ROADMAP on the branch equal `main`.
- Republished the built files to the play link in STATUS.

## Against the fix note

All four changes are reported and tested. The rammer strikes once by itself at one second and needs a new press. Key 5 is the pick: a swing every 490 ms, a stone every three hits, 18 boulders on the road, each cracking, shrinking and vanishing. Tiles give two to five stones; six seeds hold 264 to 275 stones for 240 places, and stone is always within two tiles ahead. The ground looks, impact effects and tool poses are in, "Step closer" is gone, and the job-done line shows on tile 1 only.

The flat dirt: the builder reproduced it after partial ramming and found the unrammed rim was shaded almost the same as the firm centre. The ground's shape was correct underneath; nothing was redrawn late. The shading now keeps unfinished soil lighter.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | The flat dirt fix answers what the builder could reproduce. If the director still sees flat ground, it is a different fault and needs his exact steps. | Ask at play. |
| 2 | Players can walk through boulders. The note allowed this if blocking was not cheap; walking has no obstacle handling at all. | Carry to the verdict. |
| 3 | A loose stone lying between the player and a boulder stops the pick until the player changes angle. | Carry; watch whether it annoys. |
| 4 | The automated pace fell to 55.17 s per tile even with mining, because fewer stones are carried out of the trench. The 50 to 70 band was not needed. | None. |
| 5 | Speed with all boulders mined was 17.2 ms a frame at the median and 22.9 ms at the slow end, on the builder's machine. Fine, not generous. | Carry; check again when workers arrive. |
| 6 | Stone stand-ins still grow to fit their slots. | Stand-in art; carry. |

## Not checked

- I did not look at this build running, and did not hear it. Nobody but the director has seen it in the real play page.
- The line shown after 40 tiles has still not been seen in a browser.
- Human pace and feel. That is the fun question.
