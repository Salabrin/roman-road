# Stage 2, fix round 6: the cradle raised, and a wedge

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director played **Stage 2 · 06** and wrote:

> Functionally this works well, I wonder if we should lift it off the ground so it looks a bit less awkward though? Do you have references for what this type of thing would've really looked like back in roman days?

The planner found Roman evidence for splitting with a line of wedges set in cut holes, wooden ones soaked or iron ones hammered ([Art of Making in Antiquity](https://artofmaking.ac.uk/content/essays/2-stoneworking-tools-and-toolmarks-w-wootton-b-russell-p-rockwell/)), and none for what the stone rested on. The director approved raising the cradle (D61). Nothing in this round is shown to players as a historical claim.

## Changes

1. **Raise the cradle to about knee height.**
   - The two baulks rest on two short cross sleepers, so the top of the baulks is about 40 cm above the ground. Sleepers about 0.6 m long and 25 cm square, set in from the ends. The ties stay.
   - It is still one thing: carried, set down and refused on uneven ground as now, at the same speed factor. Drawing, placement and collision share one outline, including the sleepers.
   - Everything from round 5 holds: the block lies along it and does not move, slabs peel off the end, the last piece stays until lifted, cross-cuts drop the overhanging piece.
2. **Slabs now fall 40 cm.** They must still come to rest, stay liftable one at a time, and not end under the cradle where they cannot be reached or wedged between the sleepers. A looser heap than the shingled row is acceptable. If slabs bounce or scatter more than about a metre, damp the landing by physics values, not by placing them.
3. **A wedge in the seam.**
   - The first blow sets an iron wedge into the top of the seam and the crack opens from it. The second blow drives the wedge down and the slab parts. The wedge then returns to the hand with the hammer; it is not a new item or tool.
   - The same for a cross-cut.
   - The hammer strikes the wedge, not the stone.
4. Plain timber and iron colours, materials easy to swap.

The stamp for this round starts at **Stage 2 · 07**.

## Out of scope

Everything else.

## Checks

- `npm test` and `npm run test:roads`.
- Tests: round 5's tests still hold at the new height; every slab of a six-slab block comes to rest within a stated distance and can be lifted; none rests under the cradle; exact replay holds.
- Real controls at 16:9 and 4:3: carry and place the raised cradle, split a six-slab block and a dug stone, lift every slab, cut one across. The 90 degree turn check while carrying the cradle.
- Screenshots: the raised cradle empty and loaded, from standing height; the wedge set; the wedge driven and the slab parting; the slabs at rest.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
