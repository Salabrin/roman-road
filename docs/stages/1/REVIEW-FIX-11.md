# Review of stage 1, fix round 11, by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `ffaf85c` against [FIX-11](FIX-11.md). The published build shows stamp **Stage 1 · 12 · ffaf85c**; the builder's checks ran on `17cf8bb`, and only the results changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing. Whether the ground now feels dug is a judgement only he can make.

## What I checked and how

- Read the builder's results against the fix note.
- Ran on Node 22.24 from a clean install: `npm test` 49/49, `npm run bot` printed `2121 orders sent, 1524 cuts, 264 prints, 36 m paved in 1236.99s` with the same split by job, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- The rules import no engine or browser code. The built files are HTML, CSS and JavaScript only. STATUS, DECISIONS, DESIGN and ROADMAP on the branch equal `main`.
- Republished the built files to the play link in STATUS.

## Against the fix note

All seven changes are reported and tested. The bite is a wedge 0.58 m wide, 0.98 m long and 0.31 m deep with a ragged seeded edge, reaching the floor in two strokes. Soil settles at fixed steps to 64 degrees when loose and 76 when firm, conserving volume. Eight clods a bite lie about for five seconds. The rammer presses a round print with a rim. The ground is drawn three times finer than the rules' grid by smooth interpolation, shaded per pixel, with grain made in code. Walking on paving is a third faster. The road is 36 m with two outcrops and 66 to 69 stones for 60 places. The rules' grid and exact replay are unchanged.

The builder looked at 32 ground pictures and reports no triangle edge or grid step in any.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | The whole road takes the automated player 20 min 37 s, on target, but it assumes perfect aim, every blow green and no searching. A person will be slower. Digging is a third of it: 1,524 strokes. | Ask at play whether digging drags. |
| 2 | To hit the time, the rammer's head is 1.2 m across and the spade strikes every 285 ms, about twice as fast as before. Both may look wrong for a hand tool. | Ask at play. A smaller head with a shorter road is the alternative. |
| 3 | Overlapping prints are faint, and repeated cuts can leave a fairly square hole. | The builder's own caveats; judge at play. |
| 4 | Clods vanish after about five seconds. | Say if they should stay longer. |
| 5 | Frames: 17 ms median, 23 ms slow end, worst 34 to 40 ms. Unchanged from before in spite of the finer drawing. | Carry. |
| 6 | Hands, rocks, the highlighted stone and boot marks are still plain faceted shapes. They will stand out more against the new ground. | Stand-in art; raise when art direction is set. |

## Not checked

- I did not look at this build running, and did not hear it. Nobody but the director has seen it in the real play page.
- The whole 36 m has not been played by hand by anyone.
- Human pace and feel. That is the fun question.
