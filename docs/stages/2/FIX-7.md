# Stage 2, fix round 7: plants that show where to cut

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director played **Stage 2 · 07** and wrote:

> For the new vegetation, it's hard to understand where I'm meant to hit it and what the hitbox is, what can we do to remedy this issue?

A blow cuts only the limbs that a 9 cm deep sweep crosses, and leaves hide the limbs. He approved the planner's remedies (D62). Leaves will become denser in later art work, so nothing here may rely on seeing the wood through the leaves.

## Changes

1. **A forgiving sweep.** The billhook cuts every limb within a band about 25 cm deep, and as wide as the swing that is drawn. The drawn blade must pass through what it cuts: widen the drawn arc if needed so the two agree. Values in tuning.
2. **The limbs about to be cut stir.** While the billhook is aimed at a plant within reach, exactly the limbs the next blow would sever move slightly, with their leaves, as a planted pole lifts when aimed. No outline, no colour change, no marker. Nothing stirs when the blow would cut nothing.
3. **A miss shows why.** A blade that passes through leaves only makes those leaves shake and drop a few, and cuts nothing. A blade that meets wood throws chips and jolts the limb. A thick limb that needs a second blow shows the notch from the first.
4. **The blade finds wood near the aim.** Only when the sweep would otherwise cross no limb: if a limb of the aimed plant lies within about 25 cm of the sweep, the sweep shifts onto it, at the height aimed. The stir in item 2 shows the result before the click. Never across to another plant.
5. Holding the button keeps cutting, each blow re-aimed by the same rules.

The stamp for this round starts at **Stage 2 · 08**.

## Out of scope

Plant shapes, sizes, limb counts and surfaces. Everything else.

## Checks

- `npm test` and `npm run test:roads`.
- Tests: the set of limbs reported for the stir equals the set the blow severs, for many aims on each plant kind; a sweep within the band cuts and one outside does not; the shift applies only when nothing else would be cut and only within its distance and the same plant; a leaf-only blow changes nothing; exact replay holds.
- Report, for each plant kind on seed 42 aimed at the middle of the plant from four sides: blows to clear before and after this round, and how many blows cut nothing.
- Real controls at 16:9 and 4:3: clear one of each kind by aiming where it looks natural, without aiming for stems. The 90 degree turn check with the billhook.
- Screenshots: each plant with limbs stirring under the aim; a leaf-only miss; a notched thick limb.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
