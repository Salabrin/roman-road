# Stage 1, fix round 17: level paving, stones trimmed to fit, a stack in the hands

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 17** on 2027-01-01, sent the screenshot below, and wrote:

> * Let's have clearer distinctions between plant types (i.e. single vs 2 vs 3 actions etc.) I want each hit to visibly reduce its size
> * Let's allow the player to pick up multiple tiles (~4?)
> * The tiles are very shallow compared to the depth of the road, not sure what we should do here.
> * It seems like all tiles from the same stone are the same shape, that doesn't feel right

![Slabs lying far below the ground](FIX-17-shallow.png)

On depth he chose "Thicker now, rubble on roadmap". The decision row is [D53](../../DECISIONS.md). Item 2 below is the planner's answer to your round 16 finding that holes could not be closed; the director has been told and has not objected.

## Changes

1. **The road top sits at ground level.**
   - The hard floor moves up: start with about 20 cm below the ground, where it is 42 cm now. Retune the spade so reaching the floor still takes deliberate work, not one careless stroke; say what you chose.
   - Slabs become thick blocks: start with 16 to 20 cm. Laid on the rammed floor, their tops end level with the ground beside the road, within a couple of centimetres, along the whole road.
   - Rough stones grow to match, with volume conserved: a stone gives two or three slabs. Keep them liftable and the block loadable.
   - Sand rises to the slab tops. From the verge the finished road reads as a flat stone surface flush with the land, not a floor at the bottom of a ditch.
2. **A slab is trimmed to its place.** Replaces "never overlap".
   - A slab may be offered overlapping slabs already laid, or the road's edge. For each one it overlaps, it is cut straight along that neighbour's edge line, less the joint. Straight cuts keep it convex.
   - It is accepted if what remains is at least half of the slab's area (in tuning) and no narrower than the 12 cm minimum. Otherwise it is refused as now.
   - The outline shows the trimmed shape before the click. On laying, the waste breaks off as chips and is gone.
   - Slide-flush still runs first; trimming handles what sliding cannot.
   - Cutting a slab on the block stays, for players who want it.
3. **Every slab has its own shape.** Slabs from one stone no longer share an outline. Each gets its own seeded polygon and size, within what the stone could yield.
4. **A stack in the hands.** The player carries up to four slabs, seen as a stack. Picking up adds to the top; laying, setting down or tossing takes the top one; the outline shows the top one. Walking speed does not drop. Rough stones stay one at a time. Switching tool sets the whole stack down as a pile.
5. **Plants.**
   - Three kinds, told apart at a glance by size and silhouette: one cut, two cuts, three cuts. For example low weeds, a bush, a woody shrub with a thick stem.
   - Every cut visibly takes part of the plant away: it gets shorter and thinner, cut pieces fall, and the last cut leaves bare ground. No plant looks the same after a cut as before it.
   - The bigger patch a plant holds (D43) still scales with its kind.

The stamp for this round starts at **Stage 1 · 18**.

## Out of scope

A rubble or gravel layer (now on the ROADMAP). Kerbstones, camber, packing scores. No change to ramming, dirt, mining, the pick or the block's controls. Sound stays off.

## Checks

By the director's instruction ([WORKFLOW](../../WORKFLOW.md)): `npm test`, the build, a short real-control run of each basic action at 16:9 and 4:3, and a casual paving run. No whole-road runs.

- `npm test`: slab tops are within 2 cm of ground level on a rammed floor; a slab overlapping one neighbour is trimmed along its edge and accepted above half its area, refused below; trimmed slabs stay convex and never overlap; slabs from one stone differ in outline; volume is conserved from stone to slabs; the stack holds four and not five, and lays from the top; each plant kind takes its number of cuts and shrinks with each; exact replay holds.
- **Casual paving run**, the same script and seed as round 16, so the numbers compare: offers, laid, refused and why, holes left, metres paved, time. The aim is a finished three-metre patch.
- Screenshots: the finished patch from the verge and from above, beside `FIX-16-look.png`; a cross-section view at the road's edge showing the slab tops against the ground; an outline showing a trim before the click and the result after; three slabs from one stone side by side; a stack of four in the hands; each plant kind whole and after each cut.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
