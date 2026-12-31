# Stage 1, fix round 6: mining, and more to see

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 07** and wrote [play notes 5](PLAY-5.md) on 2026-12-31, which also record what other games do. The decisions are [D34 to D37](../../DECISIONS.md).

The stage's fun question is unchanged: are ten tiles by hand satisfying, and do the jobs feel different?

## Changes

1. **Rammer releases itself at the end (D34).** When the marker reaches the end of the bar, the rammer comes down by itself as an ordinary blow at the point aimed at. The button must be let go and pressed again to start the next blow. This replaces waiting at the end.
2. **Mining (D35).**
   - **Boulders.** The rules place boulders beside the road from the seed, at irregular spots on the shoulders, about one for every two or three tiles. Keep them clear of the trench, the dirt heaps and each other. A boulder is solid to stones. Make it solid to the player if that is cheap; say what you did.
   - **The pick.** A new tool on the next tool key. Hold the button while aiming at a boulder in reach and the pick strikes on its own rhythm, as the spade does. No timing and no weak points.
   - **What a boulder does.** Every few blows it cracks and sheds one loose stone, which falls and rolls as stones do now and can be picked up, thrown, piled and laid. The boulder visibly shrinks as it gives stones and is gone when it has given its last. Each blow is seen and heard: chips, dust, a sound made in code.
   - **Uneven stone.** A dug tile now gives between two and five stones, from the seed, instead of exactly six. Each boulder gives a number of stones from the seed.
   - **Always enough.** Two rules the placement must keep, with a test for each: over the whole road, tiles and boulders together hold 10 to 15 percent more stone than the 240 places need; and for every tile, the stone available from tile 1 up to a few tiles beyond it is enough to pave up to it, so the player never has to walk far back for stone. Numbers live in tuning.
   - **The job list.** Mining is not a job of a tile. The four jobs per tile stay as they are.
   - **Range cues** from round 5 apply to boulders and the pick.
3. **Less UI, more to see (D37).** The director: "I don't like the over reliance on UI for indications on success and failure... I'd want more visual cues".
   - **The ground tells the state.** Four looks that cannot be confused at a glance: grass; bare earth once cleared; a clean-edged trench of loose, lumpy, lighter soil once dug; dark, smooth, flat earth where rammed. Part-rammed ground shows firm patches and loose patches side by side, so the player can see where to strike next without any overlay.
   - **A green blow is seen and heard.** A wider ring of dust, the ground visibly sinks further, the view jolts a little, the sound is deeper. An ordinary blow gives a small puff.
   - **Reach by the tool's pose.** Out of reach, the tool is held low; in reach it comes up ready. Remove the words "Step closer". The crosshair states, highlights and ground marks stay.
   - **Job-done line on the first tile only.** After the first tile, a finished job is told by the ground, the flash, the sound and the tick. The job list stays.
   - **The rammer's bar stays**, small and near the crosshair.
4. **Flat dirt bug.** The director: "There's an issue with the dirt looking flat until you swing the rammer and only then can you see the actual state of the ground". Reproduce it first and say what caused it. The ground must show its true shape and firmness at all times, with any tool in hand, including straight after digging and after switching tools.

Pace: mining adds work, so the band widens to 50 to 70 seconds per tile, measured with the automated player, which must now mine what it needs. Record any tuning you change. The stamp for this round starts at **Stage 1 · 08**.

## Out of scope

Everything the earlier notes list, and also:

- Processing, cutting or dressing stones (D36: on the roadmap, not designed).
- Stones of different sizes, shapes, kinds or weights. Fitting stones to gaps.
- Timing, weak points or any skill game on the pick.
- Tool wear, stamina, carrying more than one stone, carts or baskets.
- Boulders in the road's path, or anything that blocks the road.
- Any text that states how Romans got or shaped their stone. Nothing on this is verified.

## Checks

The same rows as the note, with these additions:

- Tests: the rammer strikes by itself at the end of the bar and needs a new press; a boulder gives its seeded number of stones and is then gone; held mining strikes no faster than its rhythm; a mined stone is an ordinary loose stone; the two "always enough" rules hold on at least six seeds; the same seed gives the same boulders, yields and resting positions; the whole road can still be finished from several seeds.
- Automated player: before and after, with how it gets its stone and each summary line that moved.
- Screenshots: a whole boulder, a part-mined one with stones lying by it, and the spot after it is gone; the four ground looks side by side; a part-rammed bed; a green blow and an ordinary blow; the tool low and the tool ready; the ground straight after digging with each tool in hand.
- Play two whole tiles through the real controls, mining what the tiles lack.
- Speed with every boulder mined and the stones lying loose. Say what you measured.
- Confirm the built files still make no WebAssembly request and add no sound files.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
