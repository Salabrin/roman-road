# Stage 1, review of fix round 16

2027-01-01, by the planner. Branch `stage/1-one-tile` at `bd20bf2`, stamp **Stage 1 · 17 · bd20bf2**. Against [FIX-16](FIX-16.md), D51 and D52. No verdict: the director has not played this build.

## Rerun by the planner

Only the checks the director asked for ([WORKFLOW](../../WORKFLOW.md)).

| Check | Result |
|---|---|
| `npm test` | 64 of 64 pass, 27 s |
| `npm run build` | pass, HTML, CSS and JS only |
| Doc check, protected docs equal to main, rules boundary | pass |
| Whole-road tests and automated player | Not run. They no longer compile against the new paving and are excluded from the build. |

## Against the note

| Item | Finding |
|---|---|
| Lumps pressed flat | Built: up to 20 cm over at most 15% of the footprint. The director's screenshot case was rebuilt by the builder and now passes. |
| Mason's block | Built. Hands (key 4) load it, hold to strike, movable when empty at 58% speed. Key 6 removed. |
| Slabs | Full-width layers, five to seven sides, 51 to 75 cm across, 9 to 13 cm thick, same mesh carried and laid. |
| Laying | Any angle in 5 degree steps, slides up to 20 cm and 15 degrees to sit flush, 3.2 cm joint. |
| Sand and holes | Sand fills gaps up to 12 cm; cuts go down to 12 cm (the director's answer to the builder). |

## The finding that matters

**Ground is no longer the problem; holes are.** In the builder's casual run over three metres, no stone was refused by the ground. But 39 whole slabs left 36 holes, and 53 further offers of cut pieces closed only five of them, with 38 refused for overlap. After eleven and a half minutes the patch was not finished and the length reading was still zero.

This is what random convex stones do: they leave three-cornered pockets that another convex stone rarely fits. Cutting a slab in half does not make the shape of the pocket. The rule "never overlap" makes the player find an exact shape, which is the jigsaw the director wanted to avoid.

The planner's proposal: **let the stone be trimmed to the place.** A slab may be laid overlapping stones already down; the overlapping part is struck off as it is set, with chips, as long as enough of the slab remains. Any hole is then closed by one stone larger than it. The skill becomes choosing and turning a stone so little is wasted.

## Other points

- One rough stone kept drifting in a pile of 106 in a stress probe. Harmless so far.
- A final chip too small to halve stays in the hand; a cut may need approaching from another side. Both may feel odd.
- The planner has not seen the build running.

## For the director to judge

1. Does the paved surface look like the road you want?
2. Is the mason's block better than a hammer in the hand?
3. Try closing holes. Is it as hard as the numbers say?
