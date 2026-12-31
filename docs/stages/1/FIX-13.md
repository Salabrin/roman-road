# Stage 1, fix round 13: dirt that behaves, ground you walk on

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 13** on 2026-12-31 and wrote:

> * Still too hard to place a tile, it's also pretty hard to tell tempered from untempered ground, let's try to improve the difference between the layers and be more forgiving of small isolated spots of dirt
> * It's pretty hard to get the dirt all go out in the direction you're aiming, feels like it splashes all over the place, also the mounds don't collect in a realistic way, let's see if we can improve that. Part of the issue is that it collects into tall mounds instead of sliding around like real dirt would so you get odd peaks that don't look realistic
> * Can't dig dirt that's outside the bounds of the road, want to be able to do that to move it
> * Mounds should modify walkable terrain so the player walks on them (or can't walk if there's a big tall pile with no way up). Feeling this both on and off the road, walking is always on a flat plane with no elevation regardless of ground state
> * The back of the road has an invisible barrier on it that the dirt can't fly past
> * Switching tools while hand hold a stone should cause the stone to drop to the ground

("Tempered" is the director's word for rammed.) The decision row is [D48](../../DECISIONS.md).

## Changes

1. **Paving that is easy to lay.** Two rounds have not made it easy enough, so move the rule a long way and report.
   - **Isolated spots do not count.** Under a stone's footprint, ignore any unready patch that is small and alone: a spot of thrown dirt, a clod-sized bump, a small loose or shallow patch. Start with: any connected unready patch up to about 25 cm across is ignored, any thin layer of thrown dirt up to about 4 cm is ignored everywhere, and the stone is accepted when at least 70 percent of the footprint is ready and nothing is more than about 8 cm off. Laying presses everything under the stone flat and firm and squeezes thin dirt out of the way.
   - **Say why it failed before.** From the rules, measure what the typical refusals in real-control play actually were (which condition, how much of the footprint) and report it, so the numbers are set from evidence.
   - **The outline stays honest** and shows only what really blocks.
2. **Rammed ground must be unmistakable.** At present loose and firm ground differ mainly in roughness, and the director cannot tell them apart.
   - Give firm ground its own tone, clearly darker than the loose pale floor, as well as its flat tight surface. The edge between firm and loose is crisp enough to follow with the eye from standing height.
   - Keep the other looks distinct from it: brown topsoil and thrown dirt (dig), pale lumpy floor (ram), dark flat firm ground (pave). Check them side by side in daylight shading and in the shade of a trench wall.
   - The rule the player learns becomes: brown means dig, pale and lumpy means ram, dark and flat means pave. Update the teaching line in `src/words.ts`.
3. **Dirt goes where it is aimed.**
   - A stroke's dirt leaves as one tight group that lands together at one predictable spot along the line the player faces. Cut the sideways scatter to a few centimetres and the spread in distance likewise. The same stance and aim give the same landing spot every time.
   - Keep the carry from the player's own movement small enough that it does not surprise.
   - Say what distance you settled on; it may be shorter than the present 2.65 to 3.05 m if that reads better.
4. **Dirt spreads like dirt.** No peaks.
   - Thrown dirt is loose and cannot stand steeply. Give it its own low resting slope, near 35 degrees, separate from the steeper slopes that cut faces in undisturbed soil may hold. Dirt landing on a mound runs down its sides, so repeated throws build a low, broad, rounded mound that widens as it grows.
   - Settle enough each step that a peak never survives to be seen, without stutter.
   - Dirt runs downhill into the dug bed if a mound's foot reaches the edge, as real spoil would.
   - Soil is still conserved.
5. **Thrown dirt can be dug anywhere.** The spade digs thrown loose dirt wherever it lies, on the verges as well as the road, and throws it on as usual. The original ground of the verges still cannot be dug. This replaces the narrow rule that only dirt directly over a stone could be cleared there.
6. **No barrier at the road's ends, or anywhere.** Dirt thrown past either end of the road, or past the present 3.6 m line on the verges, must fly on and land. Extend what the rules track well beyond anywhere the player can stand and throw, on all four sides, at whatever resolution is cheap. Nothing in flight may stop at an invisible line.
7. **The player walks on the real surface.**
   - The player's feet follow the ground as the rules have it: down into the dug bed, up onto paving, up and over mounds, across loose stones' dirt. The view height moves smoothly, not in steps.
   - A slope too steep, or a rise too high for a step, stops the player, who must go round or dig a way. Set both limits so that climbing out of the dug bed anywhere and walking over low mounds is easy, and only a properly tall bank blocks. Say the numbers.
   - The player must never be trapped: if dirt lands on or around them, they rise with it or can always step out.
   - Reach and aim are measured from where the eyes now are, so standing in the bed and standing on a mound feel different.
   - Loose stones and outcrops behave as before.
   - The automated player walks the same surface.
8. **Changing tool drops a held stone.** If a stone is in the hands when another tool is chosen, the stone is set down at the feet, as a gentle put-down and not a toss, and the tool comes up.

Pace: report the automated player's whole-road time and the split by job. Tighter throws and walking on real ground may each move it; do not tune it back this round. The stamp for this round starts at **Stage 1 · 14**.

## Out of scope

Everything the earlier notes list, and also:

- Jumping, crouching, falling damage, stamina.
- Digging the verges' own ground, or anything that widens the road.
- Sound. It stays off.

## Checks

The same rows as the notes so far, with these additions:

- Tests: a stone is accepted over one isolated spot of dirt and over a thin dirt film, and refused over a large unready area; the same stance and aim give the same landing spot within a few centimetres; ten throws to one spot end in a mound with no slope above the loose limit and a height well under its width; dirt runs into the bed from a mound at its edge; soil is conserved through all of it; thrown dirt on a verge can be dug and thrown again while the verge's own ground cannot; dirt thrown past each end and each side lands and stays; the player's height follows the bed, paving and a mound; a tall steep bank blocks and a low mound does not; the player cannot be trapped by landing dirt; changing tool sets the stone down within a step of the feet; exact replay still holds; the road can be finished from six seeds.
- Automated player: before and after, split by job.
- Screenshots at 16:9 and 4:3: the three looks side by side from standing height and from above, in light and in trench shade; the boundary between firm and loose; a stone accepted over a dirt spot, before and after; a mound after ten and after thirty throws, from the side; dirt landed beyond each end of the road; the view from standing in the bed, on paving and on a mound.
- Play through the real controls: dig and ram a three metre stretch, throwing all dirt to one verge, pave it, walk the bed and the mound, then move the mound a further two metres with the spade.
- Speed while digging continuously with dirt landing and settling. Report median, slow end and worst frame.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
