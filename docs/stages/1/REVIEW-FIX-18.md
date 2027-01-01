# Stage 1, review of fix round 18

2027-01-01, by the planner. Branch `stage/1-one-tile` at `00e130b`, stamp **Stage 1 · 19 · 00e130b**. Against [FIX-18](FIX-18.md) and D54. No verdict: the director has not played this build.

## Rerun by the planner

| Check | Result |
|---|---|
| `npm test` | 75 of 75 pass, 35 s |
| `npm run build` | pass, HTML, CSS and JS only |
| Doc check, protected docs equal to main, rules boundary | pass |
| Whole-road runs | Suspended ([WORKFLOW](../../WORKFLOW.md)). |

## Against the note

| Part | Finding |
|---|---|
| A Everything reacts | A stroke samples its footprint and each material answers by its own row. Rammed topsoil is a tracked packed state, dents up to 3.8 cm, stays brown and blocks paving. The pick makes the spade's next bite 45% bigger. A firm print takes two spade bites to break. The pick lifts a laid slab 23 mm and the rammer seats it. |
| A Verges | **Not done, by the agreed fallback.** Native verge soil takes marks only. The builder stopped on scope: the verge is a sparse layer over solid landscape and collision. No frame cost was measured. |
| B Rigid slabs | Trimming removed; the laid polygon is the carried one. Sand to 12 cm, packing stones in sand to 25 cm. Stone has grain, flecks, marks and bevels. |
| C Action feel | Wind-up, stop on contact, recoil and variation per swing, in the view only. The pick wedges on the blow that yields a stone and levers out. The planner cannot judge feel and has not seen it. |
| D Clearing | Hold works for every tool. Tuft one slice, bush three groups of stems, woody trunk three blows. Brush is gathered within 88 cm and thrown. Stumps need 74% of their depth exposed, 55% after the pick. |

## Placing a stone

Same script and seed, clearing adapted only.

| | Round 16 | Round 17 | Round 18 |
|---|---:|---:|---:|
| Offers | 103 | 74 | 56 |
| Laid | 47 | 55 | 36 |
| Refused | 56 | 19 | 20 |
| Enclosed holes left | 32 | 13 | 3 |
| Metres paved | 0.01 | 1.02 | 1.68 |

The packing fill did its job on holes: 3 left where there were 13. The patch is still not finished, and for a different reason: the script ran out of moves with bare ground still open at the margins (2.09 m² against 1.45 m²), and 20 of 56 offers were refused for overlap or the edge. So the remaining difficulty is fitting a rigid stone into the space left beside others and against the road's edge, not holes.

## Other points

- A small packed-topsoil patch blocks paving even when isolated. That may bring back the refusals over crumbs that rounds 13 and 14 removed. Watch for it.
- Brush is not simulated as bodies; it falls by animation and lies as footprints.
- Performance was not measured this round.

## For the director to judge

1. The feel of each tool, above all the pick.
2. Ram topsoil, spade a firm patch, hit a slab with the pick: does each reaction read?
3. Clearing: more involved in a good way, or a chore?
4. Paving at the road's edge and into the last gaps.

## Follow-up the same day

The director found that in build 19 "Moving the mouse tilts instead of turning the camera". Cause, per the builder: the body lean rolled the camera during swings and left Babylon's camera with a tilted up vector, so a 90 degree turn after digging gave about 66 degrees of roll. Fixed in `846d057`, stamp **Stage 1 · 20**: no camera roll at all, with a regression check. Planner rerun: 75 of 75 tests pass, build passes, and no code rolls the camera any more. The checks in rounds before this one never turned the view after a swing, which is why it got through.
