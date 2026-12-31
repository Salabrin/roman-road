# Review of stage 1, fix round 8, by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `df93fdf` against [FIX-8](FIX-8.md). The published build shows stamp **Stage 1 · 10 · df93fdf**; the builder's checks ran on `08f0e21`, and only the results changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the builder's results against the fix note.
- Ran on Node 22.24 from a clean install: `npm test` 43/43, `npm run bot` printed `449 orders sent, 68.65 simulated seconds per tile, 10 tiles finished, 70.47 seconds walking with stone`, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- The rules import no engine or browser code. The built files hold no WebAssembly and no sound files. STATUS, DECISIONS, DESIGN and ROADMAP on the branch equal `main`.
- Republished the built files to the play link in STATUS.

## Against the fix note

The fault was reproduced first: each stroke was clipped to the tile aimed at, and the view drew a wall at every join. The ground is now one grid of height and firmness with shared samples on the lines; a dig on a line now lowers both sides by the same 0.368 m, and a blow firms both sides equally. Refusals, uncovering stones, clean-up and ground marks follow. Paving places, job readings and job-done effects stay per tile. No tuning changed.

A second fault was found and fixed: aiming at the dug floor close to the strip's long edge hit the verge instead.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | Only the first join and the four corners were looked at in a browser. The tests cover joins in general. | Ask the director to try a few joins further along. |
| 2 | An extra blow on finished ground now firms unfinished ground next door. This is correct under D41. | None. |

## Not checked

- I did not look at this build running, and did not hear it. Nobody but the director has seen it in the real play page.
- The line shown after 40 tiles has still not been seen in a browser.
- Human pace and feel. That is the fun question.
