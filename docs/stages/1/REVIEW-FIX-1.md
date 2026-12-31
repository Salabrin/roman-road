# Review of stage 1, fix round 1, by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `878fbd7` against [FIX-1](FIX-1.md). The published build shows stamp **Stage 1 · 03 · 878fbd7**; the builder's own checks ran on `778fe8f`, and only documents changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the rules (`src/rules/road.ts`) and the tuning file.
- Ran on Node 22.24 from a clean install: `npm test` 10/10, `npm run bot` printed `351 orders sent, 59.84 simulated seconds per tile, 10 tiles finished`, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- Republished the built files to the play link in STATUS.

## Against the fix note

All seven changes are present in the rules and tuning: the order clear, dig, ram, lay stone; seeded plants in three sizes with two-cut large ones; a ground grid of 65 by 49 samples per tile for digging and firmness; a minimum fill of 42% below which a scoop takes nothing; ramming by point; six buried stones per tile that stay with their tile; the page title and a stamp that carries the short commit. The rules still import no engine or browser code and use only seeded randomness. The builder kept out of DECISIONS, STATUS, DESIGN, ROADMAP and LEARNINGS in this round.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | Simulated pace is 59.84 seconds per tile, at the top of the 45 to 60 second target. | Carry to the verdict; tune if ten tiles drag. |
| 2 | Stone stand-ins visibly grow to fill their paving slots. | Carry to the verdict; stand-in art. |
| 3 | The seeded scatter loops until it finds free spots and has no attempt limit. With today's tuning it always ends; a tighter gap could hang the start. | Fix in the next round: cap attempts. |

## Not checked

- I could not look at the 3D view of this build: my check had no 3D drawing this time. The previous build was seen starting in the hosting frame; this one has not been seen there by anyone.
- Nobody has played a whole tile inside the hosting frame, or seen the line shown after 40 tiles in a browser.
- Human pace and feel. That is the fun question.
