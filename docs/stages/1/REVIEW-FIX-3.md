# Review of stage 1, fix round 3, by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `f76e8c4` against [FIX-3](FIX-3.md). The published build shows stamp **Stage 1 · 05 · f76e8c4**; the builder's own checks ran on `cc9a96a`, and only results changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the builder's results against the fix note.
- Ran on Node 22.24 from a clean install: `npm test` 15/15, `npm run bot` printed `431 orders sent, 59.7 simulated seconds per tile, 10 tiles finished`, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- Checked that the rules still import no engine or browser code and use no clock or unseeded randomness. Reach is 2.5 in tuning.
- Republished the built files to the play link in STATUS.

## Against the fix note

All six changes are reported and tested: held digging at one stroke per 550 ms with no timing; one rammer blow per click with a 190 ms recovery; hands and tools moving together in the view; reach 2.5; stones that rest where clicked, are nudged off each other, and can pave any tile; and the green tint traced to the colour of firm ground and changed to brown.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | The green: the builder proved the firm-ground colour was green-grey and fixed it, but could not reproduce a separate one-frame flash. If the director still sees a flash, it is a second cause. | Ask the director to watch for it. |
| 2 | To hold the pace after shortening reach, stroke and blow times were trimmed. Simulated pace is 59.7 seconds per tile, still at the top of the target. | Carry to the verdict. |
| 3 | If a stone is put down on grass that is later dug, it has to be lifted out of the new trench again. This follows from the rules and is reasonable, but may surprise. | Carry to the verdict. |
| 4 | Stone stand-ins still grow to fit their slots. | Stand-in art; carry. |

## Not checked

- I did not look at this build running. Nobody but the director has seen it in the real play page.
- The line shown after 40 tiles has still not been seen in a browser.
- Human pace and feel. That is the fun question.
