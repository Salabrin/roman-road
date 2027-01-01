# Stage 2, play notes 2

2027-01-01. The director played **Stage 2 · 04 · 14073fa** and wrote:

> * Moving tiles around after they're connected causes lag spikes, if we can identify the issue quickly let's resolve it
> * I don't like how the tile making animation works, that a stone turns into even tiles the second you hit it once and then evenly shoots out of one of the sides, let's do some research into how other games do this and improve the sequence
> * I don't like how we're doing the plant removal visually, that they all look the same when you cut them off and when you do one of the smaller plants it's 3 things counting as one, let's see if we can make this more realistic. Also let's use specific references for the plants and try to match them physically (i.e. height, width, limbs, etc.)
> * When you pick up stones that you dig up they still suddenly become bigger visually, let's not do that. Things should stay their size unless altered by the game mechanics.
> * Let's add some encumbrance when picking up weighty things, relative to their weight (i.e. walking around with a giant boulder should cause you to walk very slowly while walking around with a small stone should cause you to talk a bit more slowly than normal movement speed)

## What the planner found in the code (read, not run)

- **Lag.** Lifting or laying a slab recomputes the sand joints around it on a 1 cm grid and tells the physics the ground changed; when pay changes, every laid slab's joints are recomputed (`settleFee` in `src/rules/line.ts`). The view then redraws joints. Which of these causes the spike is not proven; the builder must measure.
- **Size.** A dug stone on the ground and in the hands use the same shape at the same metre size. The jump is the stone snapping from two or three metres away to about 1.5 m from the eye, drawn over everything. This is the planner's reading, not proven.
- **Splitting.** The first hammer blow scores every seam at once; each later blow releases one even layer, pushed out sideways.
- **Plants.** Three kinds differ only in size and count: a tuft (one cut), a bush (three stems on a ring, each a cut) and a woody shrub (three blows, then a stump). Every cut drops the same kind of brush bundle.

## Research

| Subject | Finding | Source |
|---|---|---|
| Splitting stone by hand | Choose and score a line; set wedges along it; strike them in turn; the tone turns to a ring as they tighten; a crack appears along the line and the stone parts. Going too fast can split it in the wrong place. | [Plug and feather, Wikipedia](https://en.wikipedia.org/wiki/Plug_and_feather) |
| Vintage Story, knapping | The player removes small pieces at their own pace with one stone on another; pieces no longer attached break off as groups. | [Vintage Story wiki](https://wiki.vintagestory.at/index.php/Knapping) |
| Lentisk (*Pistacia lentiscus*) | About 2 m tall and 3 m across; rounded, spreading, highly branched. | [Promesse de Fleurs](https://www.promessedefleurs.ie/gardening-tips/advicesheet/the-best-garrigue-bushes/) |

From the planner's memory, not checked: rockrose (*Cistus*) is a shrub of about a metre with many thin stems; Mediterranean tussock grasses stand about a metre. None of this is shown to players.

## What the planner proposes

1. **Lag.** The builder measures first, then fixes the cause; no spike over one frame's budget when lifting or laying a slab among fifty.
2. **Splitting, one seam at a time.** The block lies on the mason's block. Nothing is marked at first. A blow opens a crack along one seam at the end of the block; it runs part of the way, along an uneven line. The next blow runs it through and that slab leans away and drops beside the block under its own weight, with chips and dust. The rest of the block stays whole. Two blows per slab. Split faces are rough, not flat.
3. **Plants built from limbs, after real plants.** A tussock grass (about 0.8 m), a rockrose (about 1 m, many thin stems from one base) and a lentisk (about 1.5 m tall, 1.8 m across, a few thick branches on a short trunk). A blow severs the limbs the blade passes through, where it passes; what falls is that limb itself. The number of blows follows from the plant. The tussock is one plant and falls as one sheaf.
4. **Picking up.** A lifted thing travels from the ground to the hands in about a third of a second, and a carried stone sits lower in view. Same size throughout.
5. **Encumbrance.** Walking speed falls with the load: a small stone about a tenth slower, one slab about 15%, each further slab 10%, a quarry block half speed, the mason's block slowest. Poles and brush are free.
