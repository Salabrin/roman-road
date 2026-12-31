# Review of stage 1, fix round 2, by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `d32947c` against [FIX-2](FIX-2.md). The published build shows stamp **Stage 1 · 04 · d32947c**; the builder's own checks ran on `6f8ef8d`, and only results changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the builder's results and the change list against the fix note.
- Ran on Node 22.24 from a clean install: `npm test` 14/14, `npm run bot` printed `431 orders sent, 58.94 simulated seconds per tile, 10 tiles finished`, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- Checked that the rules still import no engine or browser code and use no clock or unseeded randomness.
- Republished the built files to the play link in STATUS.

## Against the fix note

All five changes are reported and tested: the two-click spade with a seated window (sinks 400 ms, seated 850 ms, early heave takes 18%, late lifts nothing), dirt volume summed from the real change in the ground and thrown to the nearer side, stones carried one at a time to a marked pile pad, one compaction per rammer blow on a 375 ms beat, and a scatter limit of 128 attempts that fails loudly. The builder stayed out of the planner's documents.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | To hold the pace, the builder widened the rammer's reach so four areas cover a tile. Ramming is now the shortest job. | Carry to the verdict: does ramming still feel like work? |
| 2 | The spade shows a gold marker and the words "Click now to heave" during the window. The fix note allowed a cue; this is a strong one. | Carry to the verdict: is the cue wanted, or should the spade's own motion be enough? |
| 3 | The upper grip can leave the screen at the top of a close rammer strike. Stone stand-ins still grow to fit their slots. | Stand-in art; carry. |
| 4 | Simulated pace is 58.94 seconds per tile, still at the top of the target. | Carry to the verdict. |

## Not checked

- I did not look at this build running. The builder played a whole tile inside a local sandboxed frame using right-button look; nobody but the director has seen it in the real play page.
- The line shown after 40 tiles has still not been seen in a browser.
- Human pace and feel. That is the fun question.
