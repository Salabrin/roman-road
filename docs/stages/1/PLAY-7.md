# Play notes 7, on builds Stage 1 · 09 and 10

2026-12-31. The director's words and what the planner proposes. Proposals are not approved until the director says so.

## The director's words

> Seems like you can't affect 2 sections at the same time (i.e. a dig only affects one section or another, same for tampering) let's fix that

Done in [fix round 8](FIX-8.md).

> Let's fix responsiveness. If the screen's ratio is under 16:9 the hands are almost off screen

Written as [fix round 9](FIX-9.md).

> Another 2 things:
>
> * Let's get rid of this concept of tiles. Just clear space, tamper it, and if it's big enough for a floor tile then allow the player to place it.
> * I don't like this idea that you dig cleanly around stones, I want it to behave a bit more physically
> * Let's have plants capture a big of a bigger radius under them

## What the planner proposes

1. **No tiles.** The road is one strip of ground with no sections.
   - A paving stone can be put down anywhere on the strip where the ground under the whole stone is clear of plants and loose stones, dug to depth and rammed firm, and where it does not overlap a stone already laid. It goes where it is aimed, lies flat, and stays. There are no fixed places.
   - While a stone is carried, the ground aimed at shows whether it would be taken: an outline of the stone, solid where it fits.
   - The six fixed places, the per-tile job list and the per-tile job-done flash and line go. In their place is one reading: how much of the road's length is paved. A laid stone lands with its own thud and puff.
   - The road is finished when it is paved from end to end with no gap wider than a set small amount.
   - Dirt heaps are spaced along the shoulder instead of one per tile. Stone supply is counted per stretch of road instead of per tile.
   - This reverses the earlier choice of "slots for paving" (D27) and replaces "pay per tile" in stage 2 with pay by length.
   - The planner reads "clear space, tamper it" as shorthand and keeps digging: the ground must still be dug before it is rammed.
2. **Buried stones behave physically.** A buried stone is a real object in the soil at its own depth. The spade rings off it and cannot take soil from under it. Digging around it exposes it bit by bit; once enough of it is free it comes loose, and may tip or settle into the hollow. It can be lifted only when it is mostly exposed.
3. **Plants hold more ground.** The patch a plant protects from the spade grows; the exact size is tuned by the builder and shown by the plant's spread.
