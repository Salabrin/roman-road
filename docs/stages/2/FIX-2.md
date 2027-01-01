# Stage 2, fix round 2: less labour, and stones that keep their shape

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director played **Stage 2 · 02** and wrote:

> * Stones physically change shape and popout once you've dug them out enough, they shouldn't do that
> * Making the road is now too labour intensive and takes too long. I think we can mitigate by:
>    * Ramming ground should have a wider radius and should be a bit more forgiving
>    * Spade should dig a bit more ground per load
>    * Give me distance to thrown dirt so it happens less that you throw it into previously dug ground
>    * More tiles per stone, stones should take longer to extract from a node

Recorded as D58. The numbers below are the planner's starting values; all live in `src/tuning.ts`.

## Changes

1. **Buried stones keep their shape and do not jump.**
   - A stone in the ground is drawn and collides as the same shape and size before, during and after it is dug free. What shows above the soil is the real top of that stone.
   - When enough soil is gone the stone simply becomes loose where it sits. No kick, no hop, no swap of mesh. It may settle under its own weight by physics only.
   - Say in Results what caused the change of shape and the pop.
2. **Ramming: wider and more forgiving.**
   - The rammer's print goes from 1.2 m to about 1.6 m across.
   - The green zone is half again as wide, and an ordinary blow leaves the ground flat enough to pave more often: say what you changed and measure blows per square metre before and after.
3. **Spade: more per load.** The bite grows from 0.58 × 0.98 m to about 0.75 × 1.2 m, same depth. The thrown load grows to match; soil volume is still conserved.
4. **Throw farther.** The throw reaches about 5 m instead of 3 m, still where the player aims, still landing as low mounds.
5. **More slabs per stone, slower to win.**
   - A rough stone from an outcrop is a longer block that splits into 4 to 6 slabs instead of 2 to 3. Volume is still conserved: the block is as long as its slabs are thick in sum. Slabs keep their present size and thickness.
   - The block is carried and set on the mason's block as now; the hammer takes one slab off per blow series as now.
   - Freeing a block from the outcrop takes about twice the pick blows (6 instead of 3), each blow still visibly working the face.
   - Stones dug up from the ground stay as they are.
   - Keep the outcrops' total slab yield at least as high as now.

The stamp for this round starts at **Stage 2 · 03**.

## Out of scope

Layout, pay, the ending and the paving rules. No new tools. No whole-road timing.

## Checks

- `npm test` and `npm run test:roads`.
- Tests: a buried stone's shape is identical before and after it comes loose and its speed at that moment is zero; the wider print and zone; the larger bite conserves soil; a thrown load lands about 5 m out; a block yields 4 to 6 slabs whose volume equals the block's; six blows free a block; exact replay holds.
- Real controls at 16:9 and 4:3: dig out a stone and watch it; ram a dug patch; dig and throw; mine and split one block; carry the block and turn 90 degrees.
- Report before and after for one square metre of road bed made ready to pave: spade strokes, rammer blows, seconds. And slabs per block.
- Screenshots: a stone half dug and then loose from the same view; the new rammer print; a thrown load landing; the long block in the hands, on the mason's block and split.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

2027-01-01 · Stage 2 · 03 · game commit `2e2dc32` on `stage/2-contract-line`. The delivery commit adds the results and supplies the final Git suffix.

### One square metre

| Measure | 02 | 03 |
| --- | ---: | ---: |
| Spade strokes | 12 | 8 |
| Ordinary rammer blows | 6 | 1 |
| Simulated tool seconds | 7.56 | 3.39 |
| Slabs per quarried block | 2–3 | 4–6 |
| Slabs per buried stone | 2–3 | 2–3 |

Ran `node scripts/bed-work.ts` before and after on the same clear metre centred at (0, 37.5) on seed 42. Accepted and planted the direct route through normal orders. Two strokes per aim, sweeping west with spacing at most 72% of the blade dimensions, then targeting any remaining soil. Aimed ordinary taps at the most unfinished samples, breaking ties towards the centre. The unchanged readiness check passed all 169 samples both times. Seconds include the complete 355 ms stroke and 550 ms ordinary blow cycles. They exclude walking, aiming, tool switching, charging and clearing. This measures one isolated patch.

### Cause and builder choices

- The old soil cut and collider used a box. The visible rock had tapered irregular rings and was rebuilt as the ground changed. The release path also raised the base to the hard floor and added 46 cm of drop clearance. In a seed 42 reproduction with plants removed the centre jumped from −0.341 m to +0.560 m.
- A buried stone now uses the same seeded polygonal prism in the cut, the collision bodies and the visible mesh. The mesh stays alive across soil updates and release. The centre, tilt and zero velocity carry over. A temporary pocket in the collision surface supports the part already below the hard floor until lifted. No lift impulse. The same reproduction settled down about 0.005 mm.
- The 1.6 m print fully presses a 66 cm radius on excavated ground with an ordinary blow. The outer 14 cm needs a second ordinary blow or a green hit. A green hit firms the full disc. Packed native topsoil remains ineligible. Green is 30% of the bar, starting at 51–69% with at least 8.5 percentage points between starts so there is always room to move. The old 13-point separation could no longer fit every draw.
- The spade takes a 0.75 × 1.2 m bite at the old depth and throws the measured volume 5 m from the cut on a clear aim. Existing obstructions still intercept it.
- Paired consecutive quarry yields and padded a lone final set from a separate seeded sequence. The same original slabs are available in order. Seed 42 went from 737 slabs in 300 blocks to 742 in 151. Length is the sum of the 20 cm layers, 0.8–1.2 m. The block travels across the hands and stands upright on the bench. Six pick blows free it. The first hammer blow scores, then each blow separates one layer.

### Checks

- `npm test` passed 89/89 in 24 s, including the release pose and speed, tilted footprint, settling, load conservation, throw range, ordinary pressure, green zone, extraction, layer counts, volume and supply. TypeScript and Vite passed. Checked the rules boundary and production assets for browser dependencies and test code respectively.
- `npm run test:roads` passed 1/1 with exact replay in 75 s alongside other checks. The seed 42 short road reached the summary with 6.88 m, 117 placements and 480 coins. Compared with 02 the order count went from 1,238 to 1,194. The casual pass still had 70 offers and 2 refusals, both at the edge.
- Headless Chrome with pointer lock, keyboard and mouse at 1280 × 720 and 1024 × 768 on seed 42. Both runs passed. Dug around the stone, lifted and tossed it. The half-dug and loose views shared mesh 812 and all 60 vertices. Its centre settled about 0.002 mm in these runs. Checked the throw and landing, ordinary and timed blows, and a full green print covering 357 samples. Watched the outcrop scar grow through six blows, carried the 1.2 m block through turns of ±89.95° with zero roll, set it upright, scored it and split off all six slabs. Laid, lifted and cut a slab.
- Replayed 1,463 inputs per size against the production build without the observer. Both passed. Reviewed local captures in `artifacts/stage2/screens/` and `artifacts/stage2/static/`. Compare `half` and `freed` from the same view, `wide-zone` and `print`, `landing` and `landed`, then `long-block`, `loaded` and `slabs` with the respective width suffix.

### Failures and limits

- Initial tests reproduced the jump and old tuning. Four throw fixtures still checked the old landing sites. Moved their aims or targets to match the new range, including a clear throw that otherwise hit the outcrop. The 30-block depletion replay exceeded Vitest’s five-second default after doubling the picks. Gave that test 20 seconds and kept the full depletion, settling and exact comparisons. The first control run tried to retrieve a lower slab under the new pile. The script now approaches an exposed top piece.
- No outstanding failure in the requested checks. No whole-road timing, manual feel assessment, other browsers, embedded page or exhaustive seed and terrain coverage. The spade crosses the near corner in the paired captures. The outline and face remain visible. Director review of effort and feel is pending.
