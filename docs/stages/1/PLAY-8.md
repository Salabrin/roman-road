# Play notes 8, on build Stage 1 · 11

2026-12-31. The director's words, then research, then what the planner proposes. Proposals are not approved until the director says so.

## The director's words

> * Let's make it so walking speed on tiled road is faster
> * I want to add more resolution to the ground texture. I don't mean visuals, I mean I want it to feel more physical and realistic, right now you can very much see the polygons and it feels like a game and not like digging. Look at game that do this successfully (a lot of survivor games have building mechanics that include leveling, digging, or similar)

## What the build does now

The ground is a grid of heights 7.5 cm apart, coloured point by point with no texture. One spade stroke lowers a smooth bowl nearly three metres across by up to 12 cm. So the player sees large flat-shaded triangles sinking gently, not a spade taking a bite.

## What other games do

| Game | How its ground works | Why it reads as real | Source |
|---|---|---|---|
| MudRunner | A plain grid of heights, about 12.5 cm apart: coarser than ours. | The surface is shaded per pixel from the heights, textures blend by slope, wheel tracks get a depth illusion, decals and loose particles lie on top, and larger lumps of mud are separate physical objects that break up. The author calls the deformation "pure empirics". | [Game Developer](https://gamedeveloper.com/programming/mud-and-water-of-spintires-mudrunner) |
| Drill and Delve | Voxels, with a coarse shape for collision. | A finer mesh is drawn on top and pushed in and out by a detail map, so the surface has grain the simulation does not have. | [80 Level](https://80.lv/articles/unity-indie-devs-shared-how-they-made-fully-diggable-terrain) |
| Valheim | Heights changed inside a circle shown on the ground; levelling sets them to the player's height. | Smooth, textured ground; the tool's circle shows exactly what will change; it "will leave large lumps or divots" when misused. | [Corrosion Hour](https://www.corrosionhour.com/how-does-the-hoe-work-in-valheim/) |

The lesson: none of these get their feel from a finer grid. They get it from what is layered on a modest grid: per-pixel shading and grain, a tool-sized mark, and loose material. Voxels (caves, overhangs) are not needed for a road bed and would cost the exact replay the rules rely on.

## What the planner proposes

1. **Walking on paving is faster.** About a third faster while the player's feet are on laid stone. In tuning.
2. **Keep the grid; change what a stroke does and how the ground is drawn.**
   - **A spade-sized bite.** One stroke cuts a wedge about half a metre across with an irregular edge, a steep cut face on the far side and a little raised lip, and goes deep: two strokes on one spot reach the floor. It replaces the wide shallow bowl.
   - **Soil slumps.** A cut face steeper than loose soil can stand crumbles a little after the stroke, so edges are never knife-clean and holes look dug.
   - **Loose material.** Each bite throws clods that land, roll a little and lie about for a while near the cut, as well as the clod that flies to the heap. Small ones are drawn only; nothing collides with them.
   - **The rammer stamps.** Each blow presses a flat round print the size of its head, with a slight rim, so rammed ground is visibly made of overlapping prints.
   - **Per-pixel ground.** Draw the surface with fine grain made in code (no image files): crumbly brown topsoil, pale floor with a different grain, smooth firm ground, and sloped cut faces showing soil layers. Shade from a smooth interpolation of the heights so triangles do not show. The grain is view only.
3. **Pace.** Smaller bites mean more strokes. The work already takes about 84 minutes for 144 m. The planner proposes cutting the stage 1 road to 36 m (a quarter) with two outcrops, so a full play is back near 20 minutes, and tuning from there.
