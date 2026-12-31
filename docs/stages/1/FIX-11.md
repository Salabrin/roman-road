# Stage 1, fix round 11: ground that feels dug

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 11** and wrote [play notes 8](PLAY-8.md) on 2026-12-31: "right now you can very much see the polygons and it feels like a game and not like digging". The notes record what other games do. The decision is [D45](../../DECISIONS.md).

The lesson from the research: the feel does not come from a finer grid. It comes from a tool-sized mark, loose material, and per-pixel shading and grain on top of a modest grid. Keep the height grid in the rules and its exact replay. Do not move to voxels.

## Changes

1. **A spade-sized bite.** Replace the wide shallow bowl (a 1.46 m radius, 12 cm a stroke).
   - One stroke cuts a wedge about half a metre across, at the point aimed at, oriented by where the player stands: a steep cut face on the far side, a ramp on the near side, and a small raised lip of spoil at the edge.
   - The outline of the bite is ragged, from the seeded random source, never a clean circle, and never the same twice in a row.
   - It goes deep: two strokes on the same spot reach the pale floor. The floor still stops the spade.
   - Buried stones, plants and the strip's edges limit a bite as they limit digging now.
   - The mark on the ground that shows where the tool will land shrinks to match.
2. **Soil slumps.** After a stroke, any slope steeper than loose soil can stand settles: a little soil moves downhill, in the rules, at fixed steps, until the slope is within a set angle. Firm ground stands steeper than loose ground. Soil is conserved except what the spade removes. Keep it cheap: settle only near the change.
3. **Loose clods.** Each bite throws several clods of different sizes that land near the cut, roll a little and lie there, fading after a while or when the ground under them changes. View only; nothing collides with them and the rules do not know them. The clod that flies to the heap stays. Cap their number.
4. **The rammer stamps.** A blow presses a flat round print the size of the rammer's head at the point aimed at, with a slight rim, in place of the 1.76 m radius of gentle firming. A green blow presses deeper and firms fully in one go; an ordinary blow needs two on the same spot. Rammed ground is visibly made of overlapping prints. Tune the head size so ramming is not a chore; say what you chose.
5. **Grain instead of triangles.** Draw the ground so that no triangle edge or grid step can be seen at standing height or when looking straight down at the feet.
   - Shade from a smooth interpolation of the heights, per pixel.
   - Fine grain made in code, with no image files: crumbly brown topsoil, the pale floor with a different and harder-looking grain, firm ground smooth and tight, and steep cut faces showing the soil's layers from brown down to pale. The grain may also displace the drawn surface slightly. It is view only and must not change what the rules read.
   - The three looks of D44 must stay unmistakable: brown means dig, pale and lumpy means ram, pale and flat means pave.
   - If the drawn surface needs finer geometry than the grid, add it in the view by interpolation. Do not change the rules' grid unless you must; if you must, say why.
6. **Walking on paving is faster.** While the player stands on laid paving, walking speed is about a third higher. In tuning. The change in speed is eased over a short moment, not a jolt.
7. **A shorter road.** The stage 1 road is 36 m long, not 144 m, with two outcrops, and the supply rules restated for that length. Length in tuning.

Pace: report the automated player's time for the whole 36 m road, and split it by job (clearing, digging, lifting, mining, carrying, ramming, laying, walking). The aim is a whole road in about 20 minutes of simulated play. Tune bite depth, print size and rhythm toward that, and record every number you change. The stamp for this round starts at **Stage 1 · 12**.

## Out of scope

Everything the earlier notes list, and also:

- Voxels, tunnels, overhangs, water, mud, wet soil.
- Clods or dirt that must be handled, carried or cleared. The dirt heap stays as drawn.
- Image or sound files. Everything is made in code.
- Any change to paving, stones, outcrops, plants or the outline beyond what the shorter road forces.

## Checks

The same rows as the notes so far, with these additions:

- Tests: a bite removes soil only within its ragged outline and reaches the floor in two strokes; two bites at one aim differ in outline; slumping conserves soil, ends within the set angle and replays exactly; a print firms only what is under the head; a green print firms fully in one blow; walking speed is higher on paving and unchanged elsewhere; the 36 m road can be finished from six seeds in order and scattered; the supply rules hold; exact replay still holds across different frame batches.
- Screenshots at 16:9 and 4:3, from standing height and from straight above the feet: one bite; three overlapping bites; a hole dug to the floor with slumped sides and clods around it; one print; a patch of overlapping prints beside loose ground; the three looks side by side; a cut face showing the layers; a buried stone half exposed in the new ground. For each, say whether any triangle edge or grid step can be seen, and be strict.
- Play through the real controls: dig, ram and pave about four metres, at 16:9 and 4:3.
- Speed while digging continuously and while walking the finished road with every stone laid. Report median, slow end and worst frame. The slumping and the finer drawing must not make play stutter.
- Confirm the built files still make no WebAssembly request and add no image or sound files.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
