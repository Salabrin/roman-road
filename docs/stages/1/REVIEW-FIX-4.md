# Review of stage 1, fix round 4, by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `a3096e5` against [FIX-4](FIX-4.md). The published build shows stamp **Stage 1 · 06 · a3096e5**; the builder's own checks ran on `225259c`, and only the check script and results changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the builder's results against the fix note.
- Ran on Node 22.24 from a clean install: `npm test` 19/19 in about two seconds, `npm run bot` printed `431 orders sent, 55.53 simulated seconds per tile, 10 tiles finished`, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- Checked that the rules import no engine or browser code. The built files contain no `.wasm` file.
- Republished the built files to the play link in STATUS.

## Against the fix note

All five changes are reported and tested. Stone physics uses `cannon-es` 0.20.0, a pure JavaScript library, stepped by the rules at 10 ms with sleeping bodies; the replay test gives identical positions and rotations whether time arrives in one piece or in many (A12 holds). Holding the rammer strikes every 550 ms. Reach is 3.5. Each tile has one dirt heap on the left, clear of the trench. Laying keeps its six places.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | The dirt heap is only drawn, so a stone put down inside it is hidden by it. | Carry to the verdict. If it bothers, the cheap fix is to refuse a drop there or to nudge the stone out. |
| 2 | A stone dropped hard against a wall or the edge of the world once flew several metres; the builder softened this and added a test, but a stone against a building can still tip away. | Carry; watch for odd bounces. |
| 3 | Replay is proven on one machine and one runtime. It is not proven that two different browsers give the same resting positions. | No action in v1: there is no saving and no sharing of replays. Revisit before either. |
| 4 | Speed was measured with 60 loose stones, not all 240. | Carry; check again if the director paves late and leaves most stones lying. |
| 5 | Stone stand-ins still grow to fit their slots. | Stand-in art; carry. |

## Not checked

- I did not look at this build running. Nobody but the director has seen it in the real play page.
- The line shown after 40 tiles has still not been seen in a browser.
- Human pace and feel. That is the fun question.
