# Stage 1, fix round 10: no tiles

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

Do [fix round 9](FIX-9.md) in the same piece of work and write its results in its own file. One build, one stamp, starting at **Stage 1 · 11**.

## Why

The director's words are in [play notes 7](PLAY-7.md). The decisions are [D42 to D44](../../DECISIONS.md), and [DESIGN](../../DESIGN.md) "The work" describes the result. This round rebuilds the core of rounds 6 to 8; keep what still serves and remove the rest cleanly.

## Changes

1. **No tiles (D42).** "Let's get rid of this concept of tiles. Just clear space, tamper it, and if it's big enough for a floor tile then allow the player to place it."
   - The road is one strip of ground of the same length and width as now. Remove tiles from the rules: no per-tile jobs, readings, thresholds, clean-up, stone yields or heaps. Digging stays; the planner read "clear space, tamper it" as shorthand and the director did not object.
   - **Paving stones.** A laid stone becomes a flat paving stone of one standard size, the size of one of the old places, square to the road. It may be laid anywhere on the strip where the ground under its whole footprint is clear of plants and loose stones, dug to the floor and firm, and where it overlaps no other paving stone. Allow a small tolerance so one stray sample does not refuse it; put the tolerance in tuning and say what it is.
   - **Fit without slivers.** A stone goes where it is aimed, but within a small distance of a laid stone or of the strip's edge it slides flush against it. The road must be able to be paved completely with no gap that cannot be filled. Say how you did it.
   - **Finished.** The road is finished when it is paved from end to end: a set high share of the strip, with no unpaved gap longer along the road than a set small amount. Both in tuning. The end-of-road line shows then.
   - **One reading.** Replace the job list with a single small reading of the length paved against the road's length. Remove the per-tile flash, tick, sound and first-tile line. Each laid stone lands with its own thud and puff.
   - **Supply.** A random one to four buried stones for every stretch of ground the size of an old tile, spread irregularly, not on a grid. Outcrops as now. The two "always enough" rules, restated by length: over the whole road 10 to 15 percent more stones than paving needs; and for any point along the road, the stone available from the start up to four old-tile lengths beyond it is enough to pave up to it.
   - **Dirt heaps** are spaced along one shoulder; each stroke's dirt goes to the nearest.
2. **The ground shows what it needs (D44).** Colour is depth and surface is firmness, and the two must never be confused.
   - **Depth.** Topsoil is dark brown. At the right depth lies a pale, hard floor. The spade cannot cut it: it rings, stops and digs no deeper there. Brown still showing means not deep enough. Remove any other shading that could be mistaken for this.
   - **Firmness.** Loose ground is rough, with clods and small shadows. Each blow visibly flattens the patch it hits. Firm ground is flat and smooth and a little darker. On loose ground the rammer gives a dull thud and dust; on firm ground a sharp knock, a bounce and no dust.
   - **Footprints**, if cheap: the player leaves them in loose soil and not on firm ground. View only. Skip if it costs more than an hour and say so.
   - **The carried stone's outline.** While a stone is carried, its footprint is drawn on the ground aimed at, after any sliding flush. Solid when it would be accepted. When not, the failing patches show inside the outline as what they are: brown where too shallow, lumpy where loose, the plant or stone that is in the way. A click on a spot that does not fit keeps the stone in hand, as now. Off the strip, the stone is set down or tossed as now.
   - **One teaching line** on the start screen, in `src/words.ts`: brown means dig, pale and lumpy means ram, pale and flat means pave. No other new text.
3. **Buried stones behave physically (D43).** "I don't like this idea that you dig cleanly around stones, I want it to behave a bit more physically".
   - A buried stone is a real object in the soil at its own depth and tilt, hidden until digging reaches it.
   - The spade rings off it and removes no soil within its footprint, so the soil under it stays until it is lifted.
   - Digging around it exposes it bit by bit. Once enough of it is free, in tuning, it comes loose as an ordinary physical stone and may tip or settle into the hollow.
   - It can be picked up only once loose. A click on a stone still held by the soil makes it rock a little and does nothing else.
   - After it is lifted, the soil it sat on is ordinary soil to dig.
4. **Plants hold more ground (D43).** Enlarge the patch each plant protects from the spade, and make the plant's spread on screen match that patch so the player can see it. Size in tuning; say what you chose.

No pace band. The automated player works along the strip in stretches; report its time per old-tile length so it can be compared with 68.65 s, and say how it chooses where to lay.

## Out of scope

Everything the earlier notes list, and also:

- Stones of different sizes or shapes, turning a stone before laying, processing (D36).
- Contracts, settlements, laying out the line, pay (D39, stage 2). The strip stays a fixed straight strip.
- Digging or ramming outside the strip.
- Any bar, number or text for depth or firmness.

## Checks

The same rows as the note and round 9's, with these additions:

- Tests: a stone is accepted on ready ground and refused when any one condition fails (plant, loose stone, shallow, loose, overlap, off the strip); sliding flush leaves no gap between neighbours; the road can be paved to "finished" from six seeds, in order and in a scattered order; the spade cannot go below the floor; a blow flattens and firms only what it reaches; a buried stone blocks the soil under it, comes loose when exposed and cannot be lifted before; the two supply rules on six seeds; exact replay still holds; no rule or test mentions a tile.
- Screenshots, at 16:9 and 4:3: the three looks side by side (brown, pale lumpy, pale flat); a half-dug patch; a half-rammed patch; the outline solid; the outline failing for each reason; a buried stone a quarter, half and fully exposed, and after it settles; a plant with its protected patch dug around; a stretch of free paving including a flush row; the finished road and its line.
- Play through the real controls: pave a stretch about three old tiles long in scattered order, lifting at least two buried stones and carrying from an outcrop.
- Speed with every outcrop mined and a long stretch paved. Say what you measured.
- Confirm the built files still make no WebAssembly request and add no sound files.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
