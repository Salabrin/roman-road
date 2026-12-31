# Stage 1, fix round 7: rich outcrops and free order of work

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 08** and wrote [play notes 6](PLAY-6.md) on 2026-12-31. The decisions are [D38 and D40](../../DECISIONS.md). D39 (a contract and laying out the line) is stage 2 and is not part of this round.

The stage's fun question is unchanged: are ten tiles by hand satisfying, and do the jobs feel different?

## Changes

1. **Few, rich outcrops (D38).** "For stone, way less nodes, way more stones per node".
   - Replace the 18 boulders with about five large outcrops along the 40 tiles, each holding about 30 stones, placed from the seed at irregular spacing on either shoulder. Numbers live in tuning.
   - An outcrop is clearly bigger than the old boulders and still cracks, shrinks in visible steps and vanishes when empty. Thirty stones is a long job; the shrinking must read all the way down.
   - **Solid to the player.** With a rock this size, walking through it will not do. Keep the player out of it with the simplest thing that works, and out of nothing else.
   - **A loose stone must not stop the pick.** In build 08 a stone lying between the player and the rock blocked mining. With thirty stones shed at one rock this would happen constantly. The pick reaches the rock through loose stones, and shed stones are pushed far enough to spread out, not heap at the face.
2. **Less stone from digging (D38).** "make sure the amount of stones from dig is random within range (1-4)". A dug tile gives 1, 2, 3 or 4 stones, each equally likely, drawn per tile from the seed. Add a test that over many tiles and seeds all four values occur and none dominates.
3. **Always enough, restated.** Over the whole road, tiles and outcrops together hold 10 to 15 percent more stone than the 240 places need. For every tile, the stone available from the road's start up to four tiles beyond it is enough to pave up to it. Stones are still carried one at a time; the longer walk is intended. No barrow, basket or carrying several.
4. **Free order of work (D40).** The director: "you can dig at any point or ram at any point but you can't dig plants or ram stones and you can't pave unless it's leveled so you have to switch around tools". Remove every rule that makes one job wait for another job to be complete on the tile. The ground decides instead:
   - **Spade.** Digs at any spot on the road strip, on any tile, at any time, except within a plant's footprint. Digging beside a plant is fine.
   - **Sickle or hands on plants.** As now, at any time.
   - **Rammer.** Firms any bare earth it strikes, dug or not, except where a loose or uncovered stone lies under the blow. Firmness on ground that is later dug away is lost with the soil.
   - **Laying.** A paving place takes a stone only when the ground under that place is dug to depth and rammed firm. Places become ready one by one, not six at once.
   - **Buried stones** are uncovered wherever the digging reaches them, as now.
   - **A refused action shows why in the world**, not in words: the spade glances off the plant and the plant shakes; the rammer knocks on the stone with a hard sound and the stone jumps a little; a stone offered to an unready place is not taken and the place shows as loose or shallow. No text.
   - **A tile is finished** when its six places are paved. The four ticks on the job list become a plain reading of the tile's state (no plants left; bed at depth; bed firm; six places paved) and may tick in any order. The job-done flash and sound still mark each first time a reading becomes true, and the line still shows on tile 1 only.
   - The thresholds that finish the last traces of digging and ramming stay, applied per tile as now.
5. **The automated player** keeps working tile by tile in the old order, which is still legal. Add tests that the other orders work: ramming before digging does no harm, digging a second tile before finishing the first, paving one ready place while the rest of the tile is undug.

No pace band this round: carrying will lengthen the tile time. Report the automated player's line before and after, and say how much of the time is walking with stone. The stamp for this round starts at **Stage 1 · 09**.

## Out of scope

Everything the earlier notes list, and also:

- Contracts, settlements, laying out the line, a map (D39, stage 2).
- Processing stone (D36).
- Barrows, baskets, carrying several stones, throwing further.
- Digging or ramming outside the road strip.
- Any new text explaining why an action was refused.

## Checks

The same rows as the note, with these additions:

- Tests: those named in changes 2 and 5; the two "always enough" rules on at least six seeds; an outcrop gives its seeded number and is gone; the player cannot enter an outcrop; the pick works with loose stones lying at the face; the spade does nothing inside a plant's footprint and works beside it; the rammer does nothing on a stone and works beside it; a place refuses a stone until its own ground is ready; exact replay still holds; the whole road can still be finished from several seeds.
- Screenshots: a whole outcrop, half-mined and nearly gone, with its stones spread around; each of the three refusals; one place paved in an otherwise undug tile; two tiles in different mixed states side by side.
- Play two whole tiles through the real controls in a deliberately mixed order, carrying stone from an outcrop.
- Speed with every outcrop mined and the stones lying loose. Say what you measured.
- Confirm the built files still make no WebAssembly request and add no sound files.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
