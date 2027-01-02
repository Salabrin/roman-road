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

2027-01-02 · Stage 2 · 06 · Built for review.

### Decisions

- The director chose facing at set-down, with Q and E as for paving. The cut stays fixed after loading. If that angle leaves a piece below the existing minimum, I search both ways for the nearest usable direction. The director allowed a small piece to rest on the outer baulk if physically supported. I turn the heavier side inward along the same cut line and seat it over a flush tie and the rail. Both halves have mass centred on their actual polygons and fall freely if support goes away.
- The director asked to block only actual obstructions and show them in the world. I test the proposed solid against loose pieces, try the other tie for a cross-cut and pulse obstructing pieces amber on refusal. The load stays in hand. The scripted road player moves obstructing offcuts aside with ordinary orders.
- I used two 1.5 × 0.16 × 0.15 m baulks on 0.32 m centres and two flush ties. Drawing, placement and collisions use the same timber outline. The cradle keeps the 0.4 carrying factor. A block moves from the hands in 300 ms. Its back face then stays fixed and the hammer follows each new seam. I lever a freed slab about its lower edge for 140 ms, then release it just past balance with zero launch speed. Gravity and contact form the row. The last piece stays seated upright until lifted or its support is removed. Slab shapes, yield and paving tolerances are unchanged.

### Checks

- `npm test` passed 100/100 in 26.2 s. Checks include ledge refusal, the open channel, true obstructions, fixed pose, first-blow crack only, release at rest, settlement clear of the block, individual pickup, free last piece, cut support and removal, volume and exact replay. Extra local seed 42 physics checks on level ground passed for 74 blocks and 199 legal cross-cuts including recut chips.
- `npm run test:roads` passed 1/1 in 79.2 s. The short bent road took 1,690 orders, 117 placements and paid 480 coins once for 6.88 m. Cart, summary and exact replay passed. Two of 70 casual offers were refused, both at the edge. TypeScript and the production Vite build passed.
- At 1280 × 720 and 1024 × 768, `scripts/check-paving.mjs --labour` used pointer lock, mouse and keyboard, a controlled clock and a read-only observer from a fresh seed 42 contract. Carried and placed the cradle, measured 0.4 walking speed and turns of ±89.954° with zero roll. Quarry blocks of six and four took ten and six blows. The dug stone gave three slabs in four blows. Checked the stationary mesh transform through the blows, paused after the first separation and held to finish. Lifted all 13 slabs individually, tried a blocked reload, turned one slab with Q/Q/E, cut it in two blows and lifted both halves, one from the timber and one from the ground.
- Replayed all 1,314 steps per size on the uninstrumented production build with `--static --labour`. Both passed without browser warnings or errors. Reviewed local captures in `artifacts/stage2/static/` at both widths. See `cradle`, `six-loading`, `six-whole`, `six-crack`, `six-one`, `six-row`, `six-last`, `obstruction`, `four-row`, `dug-row` and `across-whole/crack/down` with width suffixes.

### Failures and limits

Early narrow cuts tipped off their support when simulated about the bounding box. Using the area centroid and seating the heavier side inward fixed that. Some resting edges chattered, so the rules also check sustained pose stability before sleeping. Early control runs aimed through the channel or at a slab covered by its neighbour. I aimed at the timber, lifted from the top of the row and corrected the pickup check to account for the four already set aside. The stowed hammer crossed the row in the first captures. I moved it to the free end and checked the production screenshots again.

Lower slabs can be obscured until the upper ones are lifted. I did not test every seed, crowded landing area, slope or pickup order, other browsers or hardware, the hosted page, or subjective play feel. The road run was the short scripted contract. No full-length playthrough.
