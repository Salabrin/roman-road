# Review of stage 1, fix rounds 9 and 10, by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `66c5868` against [FIX-9](FIX-9.md) and [FIX-10](FIX-10.md). The published build shows stamp **Stage 1 · 11 · 66c5868**; the builder's checks ran on `9afd6ed`, and only the results changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the builder's results against both notes.
- Ran on Node 22.24 from a clean install: `npm test` 42/42, `npm run bot` printed `680 orders sent, 125.69 simulated seconds per 3.6 m, 36 m paved, 139.22 seconds walking with stone`, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- The rules import no engine or browser code and no longer mention tiles. The built files hold no WebAssembly and no sound files. STATUS, DECISIONS, DESIGN and ROADMAP on the branch equal `main`.
- Republished the built files to the play link in STATUS.

## Against the notes

**Round 9.** The cause was found: the hands kept fixed sideways offsets while a narrower window took away the room for them. The hands and tools now keep their place as a share of the frame from 1:1 to 21:9, checked at six sizes and through live resizing. Reach and aim are unchanged.

**Round 10.** The strip is 4.8 m wide and 144 m long with no tiles. A paving stone is 1.6 by 1.8 m, three abreast, laid anywhere it fits, sliding up to 18 cm flush to a neighbour or the edge. A laid stone can be lifted with empty hands, as the director ruled. Finished means 99% covered with no gap along the road over 12 cm. Depth: a hard pale floor at 42 cm that the spade rings on. Firmness: clods flatten as it grows; the rammer bounces without dust on firm ground. The carried stone's outline is solid green where it fits and dashed where it does not, with the cause left visible. Buried stones sit under 3 to 4 cm of soil, block the spade beneath them and come loose at 74% exposed. Plants protect a third more ground. Footprints are in.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | **The work has nearly doubled.** The automated player went from 68.65 to 125.69 s for the length of an old tile. At that rate the 144 m road is about 84 minutes by hand; v1 was meant to be 15 to 20 minutes in all. Digging now takes repeated passes to reach the floor, nothing finishes itself, and stone is walked twice as far. | The director's call at play: a shorter road, faster tools, or both. This is the main question for the verdict. |
| 2 | The director's added request, to show in the outline a gap about to be stranded, is not in the results. It may not have reached the builder. | Ask the director whether he sent it; add to the next round if wanted. |
| 3 | Hands and tools are squeezed sideways in narrow windows and stretched in wide ones, because they are fitted as a share of the frame. | Ask at play whether it shows. |
| 4 | The carried stone can hide the near part of its own outline at close range. | Carry. |
| 5 | Speed: 17.2 ms median, 23 ms slow end, worst frame 34 ms with 72 m paved, on the builder's machine. | Carry; check again when workers arrive. |
| 6 | Tests went from 43 to 42 because per-tile tests were replaced, not dropped; the results list what the new ones cover. | None. |

## Not checked

- I did not look at this build running, and did not hear it. Nobody but the director has seen it in the real play page.
- The whole 144 m has not been played by hand by anyone.
- Human pace and feel. That is the fun question.
