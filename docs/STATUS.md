# STATUS

Updated 2027-01-01 by the planner.

## What exists

- **Stage 1 is accepted** (D55) and on `main`: the hand work of clearing, digging, ramming, mining, splitting stone and packing slabs.
- **Stage 2 is built, not accepted**, on `stage/2-contract-line`, build **Stage 2 · 08 · 5931d65**: a contract tablet, two settlements 39.6 m apart, a line laid out with poles and furrows, work only inside it, woods on the direct line, a fixed fee paid as the road advances, a cart and a summary.

## Play link

https://claude.ai/artifact/TJiC2Rpp59VsV6g9UKNGbC shows build **Stage 2 · 08 · 5931d65**. It is a private Claude page, updated at the same address for every build (DECISIONS A4).

## Next

- [Stage 2 fix round 8](stages/2/FIX-8.md) with its [addition](stages/2/FIX-8b.md) goes to the builder: clearer cues for what to cut next, fewer steps per plant, clearing a plant in about half the time, and the grass colour on re-rammed ground. Stage 2 stays open: no verdict yet on layout, pay and the ending.

## Waiting on the director

1. Give the fix round 8 prompt to the builder, then play again.

Open design questions, none blocking stage 1:

- The art direction and the rule on AI-made art.
- The size and price of the game (the brief suggests deciding after v1 is played).
- Whether maintenance and security come straight after v1 or later.
- A name.
- Whether the play link should live somewhere other than a private Claude page.

## Known wrong

- Ramming ground that is already firm can turn it grass coloured near the middle of the print: `bed.ts` sets the print field to the distance from the print's edge and `surface.ts` blends to grass above 0.16. Read in the code by the planner and the art thread, not seen running. For the next builder round.
- A road takes about 17 slabs a metre, near 700 for the direct line. A casual paving pass leaves gaps that keep the full width from closing. Nobody has built a full-length road. The planner has never seen a build running. See the [review](stages/2/REVIEW.md).
