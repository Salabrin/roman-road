# Stage 1, review of fix round 17

2027-01-01, by the planner. Branch `stage/1-one-tile` at `78dd781`, stamp **Stage 1 · 18 · 78dd781**. Against [FIX-17](FIX-17.md) and D53. No verdict: the director has not played this build.

## Rerun by the planner

| Check | Result |
|---|---|
| `npm test` | 69 of 69 pass, 31 s |
| `npm run build` | pass, HTML, CSS and JS only |
| Doc check, protected docs equal to main, rules boundary | pass |
| Whole-road runs | Suspended ([WORKFLOW](../../WORKFLOW.md)). |

## Against the note

| Item | Finding |
|---|---|
| Road top at ground level | Floor at 20 cm, slabs 20 cm, sand 4 mm below the top. Spade bite in native ground 14.5 cm, so two strokes to the floor as before. |
| Trim to fit | Slide first, then straight cuts along neighbours or the edge, kept if half the area and 12 cm of width remain. The outline shows the cut. |
| Own shape per slab | Two or three independently shaped slabs per stone; rough stones are 40 or 60 cm tall. |
| Stack | Four slabs, top one acts, no speed penalty. |
| Plants | Tuft, bush and woody shrub take one, two and three cuts; each cut sheds pieces and shrinks the plant. |

## Placing a stone

Same script and seed as round 16.

| | Round 16 | Round 17 |
|---|---:|---:|
| Offers | 103 | 74 |
| Laid | 47 | 55 |
| Refused | 56 | 19 |
| Holes left | 32 | 13 |
| Metres paved | 0.01 | 1.02 |

Better, and still not finished in a casual run. A careful continuation, with aims found by search, did finish three metres with no holes, so it can be done.

Two cautions on reading this. The script's aims were written before trimming existed, so it does not lay a slab over a hole on purpose, which a person would. And the half-area rule works against small holes: a slab dropped on a small hole loses more than half and is refused, so the player must still cut a small piece on the block first. Dropping the half-area rule, and keeping only the 12 cm width, would let any slab close any hole at the price of waste. The planner will propose that if the director finds holes hard.

## Other points

- A spade stroke centred on the socket left by a lifted stone can clip its rim.
- Laid rows come out straighter, with wider sand pockets, than the reference picture. Partly the script's fixed aims.
- The planner has not seen the build running.

## For the director to judge

1. Does the road now sit right in the ground?
2. Lay a slab partly over its neighbours and watch it trim. Then try to close a small hole.
3. Plants and the stack of four.
