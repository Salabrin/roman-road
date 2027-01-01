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

To be filled in by the builder.
