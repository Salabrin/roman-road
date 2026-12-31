# Review of stage 1, fix round 5, by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `5ad49a2` against [FIX-5](FIX-5.md). The published build shows stamp **Stage 1 · 07 · 5ad49a2**; the builder's checks ran on `2a6b83e`, and only the results changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the builder's results against the fix note.
- Ran on Node 22.24 from a clean install: `npm test` 25/25, `npm run bot` printed `411 orders sent, 57.57 simulated seconds per tile, 10 tiles finished`, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- The rules import no engine or browser code. The built files hold no WebAssembly and no sound files. STATUS and DECISIONS on the branch equal `main`.
- Republished the built files to the play link in STATUS.

## Against the fix note

All five changes are reported and tested. A level toss lands at 1.53 m; looking down within 1.2 m sets the stone straight down, so stacking stays deliberate; heaps are now solid to stones. The rammer bar runs one second, the green fifth moves at least 13 points every blow from the seeded sequence and cannot be hit by a tap, a green release does two blows' work, and at the end the rammer waits for release. Range cues, the three-beat dig, and the job-done flash, sound, line and tick are in.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | The pace rose from 55.53 to 57.57 s per tile, near the top of the 45 to 60 band. The automated player hits green one blow in three; a person who always misses will be slower at ramming than before. | Carry to the verdict: ask whether ramming now drags. |
| 2 | The tossed clod can leave the view when looking steeply down. | Carry. |
| 3 | The job list follows the tile in view. This is the builder's choice, not in the note. | Accept; say if it confuses. |
| 4 | Stone stand-ins still grow to fit their slots. | Stand-in art; carry. |

## Not checked

- I did not look at this build running, and did not hear the sounds. Nobody but the director has seen it in the real play page.
- The line shown after 40 tiles has still not been seen in a browser.
- Human pace and feel. That is the fun question.
