# Stage 2, fix round 5: the stone stays put

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director played **Stage 2 · 05** and found that the stone sliding about while it is worked looks odd. His words and the references are in [play notes 3](PLAY-3.md). He approved the proposal there (D60). The rule: once a stone is set down for splitting it does not move; the pieces do.

## Changes

1. **A timber cradle replaces the cube bench.**
   - Two squared baulks about 1.5 m long and 15 cm thick, side by side about 35 cm apart, pinned by two cross pieces. It sits on the ground.
   - It is carried, set down and refused on uneven ground as the mason's block is now, with the same speed factor. Its footprint is its real outline.
   - Plain timber colours, materials easy to swap.
2. **The block lies along the cradle**, resting on both baulks for its whole length, with its first seam towards the free end. Setting it down is one visible motion from the hands. It does not move again.
3. **Slabs peel off the end.**
   - First blow: a crack round the end seam. Second blow: the slab parts, tips away from the block and falls flat beyond the end of the block, by physics, with no push beyond the tip.
   - Each later slab falls against and over the ones before, so they come to rest shingled. They must settle and be liftable one at a time; none may end under the block or wedged in the cradle.
   - The shortening block stays supported and still. Remove the feed to the lip entirely.
   - The last piece is itself a slab. It stays standing on the cradle until lifted. So a block of n slabs takes 2 × (n − 1) blows.
   - The hammer strikes where the seam is; the player may need to stand to the side. Holding the button keeps working the same block.
4. **Cutting a slab across.** The slab lies flat across the two baulks with one end overhanging. Two blows along a line over the outer baulk: crack, then the overhanging piece drops to the ground and the other stays on the cradle.
5. Buried stones split on the cradle in the same way.

The stamp for this round starts at **Stage 2 · 06**.

## Out of scope

Everything else. No change to slab shapes, yields or paving.

## Checks

- `npm test` and `npm run test:roads`.
- Tests: from set-down to the last slab the remaining block's position and rotation do not change; no seam shows before its first blow; each freed slab starts with no added speed and comes to rest clear of the block; every slab of a six-slab block can be lifted; the last piece needs no blow; a cross-cut leaves one piece on the cradle and one on the ground; volume is conserved; exact replay holds.
- Real controls at 16:9 and 4:3: carry and place the cradle, split a four-slab and a six-slab block, lift every slab, cut one across, split a buried stone. The 90 degree turn check while carrying the cradle.
- Screenshots: the cradle empty; a block set on it; cracked; one slab down; all slabs shingled; the last piece standing; a slab across the baulks before and after the cut.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
