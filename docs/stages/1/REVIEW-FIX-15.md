# Stage 1, review of fix round 15

2027-01-01, by the planner. Branch `stage/1-one-tile` at `3da0d44`, stamp **Stage 1 · 16 · 3da0d44**. Against [FIX-15](FIX-15.md) and D50. No verdict: the director has not played this build.

## Rerun by the planner

| Check | Result |
|---|---|
| `npm test` | 58 of 58 pass, 11 s |
| `npm run bot` | 36 m paved in 2238.30 s (37:18), dressing 109.30 s |
| `npm run build` | pass, HTML, CSS and JS only |
| Doc check, rules boundary | pass |
| `npm run test:roads` | Stopped part way. The director wrote during the review: "Let's minimize these tests for now, I don't care about the whole road yet". Recorded in [WORKFLOW](../../WORKFLOW.md). |

## Against the note

| Item | Finding |
|---|---|
| Packed earth has texture | Colour variation, flecks, hairline cracks and print rims, drawn only. The planner has not seen it. |
| Pick and swing | Two-handed, wind-up, stop at contact, chips, dust, a growing fracture, shudder and jolt. Yield unchanged: one stone per three 490 ms swings. |
| Dressing | All stones come out rough and are refused by the road. Hammer on key 6, four 450 ms blows, progress kept per stone. Tested both ways. |
| Director's answers | A dressed stone keeps the loose 0.62 × 0.68 m footprint and becomes 1.6 × 1.8 m when laid. No count; one hint on the first rough pickup. |

## Points to know

- The builder's whole-road run failed one route of 13 (the automated player stalled walking round a rock), was fixed in the player, and only that route was rerun. Not a fault in the game, but the full set was not repeated by anyone.
- A stone that is 0.62 m on the ground and 1.6 m in the road is an old oddity that dressing makes more visible.
- The builder says the dressing steps change more in outline than in height. Watch whether a half-dressed stone reads.
- Digging frames are still about 34 ms at the 95th percentile; no cheap fix found.
- The branch's LEARNINGS has one builder row that main lacks. To settle at merge.

## For the director to judge

1. Does packed earth now look like earth, and is it still clearly different from loose ground?
2. Does the pick feel like it hits rock?
3. Is dressing a satisfying beat or a tax?
