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

2027-01-01 · **Stage 1 · 18** on `stage/1-one-tile`. Rules and tests in `9e9d6ce`, view and short checks in `d022c50`. The unchanged casual run improved but **missed the three-metre target**. A separate, carefully aimed continuation finished the patch.

### Decisions

- A 20 cm floor and 20 cm slabs put the top at grade everywhere. The sand surface sits 4 mm below the top. A full bite takes 14.5 cm of native ground, so fresh ground still takes two deliberate strokes. Loose spoil retains its 31 cm bite.
- Each rough stone yields two or three independently seeded convex slabs. The rough prism is 40 or 60 cm tall with the mean footprint area of its layers, conserving volume before cuts. Rough collisions still use a box. Buried stones can extend below the new floor. Exposure measures the reachable sides, and lifting leaves a socket no deeper than the floor.
- Try sliding first. For overlap, cut straight along road or neighbour faces allowing the 3.2 cm joint. At corners keep the largest viable convex piece. Test at least 50% of the offered area and 12 cm minimum width between parallel supports, then check ground under that piece. The preview shows it, chips fly on laying and lifting keeps the cut.
- Loose slabs stack in pickup order. The top supplies the outline, block, throw, set-down or lay. Use empty hands to lift laid stone. Changing tool drops the pile. Rough stones travel singly. No speed penalty.
- Yellow tuft, round bush and branching woody shrub take one, two and three cuts respectively. Each hit sheds pieces and reduces height and spread. The original root patch lasts to the final cut.

### Same casual run

`scripts/patch.ts` is unchanged from `bd20bf2`, seed 42. Both sizes gave identical numbers. These are rules orders from a fresh start, one slab per trip with estimated straight-line travel. The clock starts after bed preparation and includes quarrying, splitting, carrying, offers, retries and cutting.

| Round | Offers | Laid | Refused | Overlap | Edge | Ground | Enclosed holes left | Full-width metres | Simulated time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 103 | 47 | 56 | 43 | 13 | 0 | 32 | 0.01 | 11m 34s |
| 17 | 74 | 55 | 19 | 18 | 1 | 0 | 13 | 1.02 | 11m 12s |

The first 40 placements took 439.561 s. The script added 15 small pieces, closing 11 of 24 holes. It quarried 17 rough stones and made 20 extra cuts in all. Bare ground including open margins fell from 2.00 to 1.45 m². Total 672.119 s. Overlap and edge are the refusal reasons after sliding and trimming could not produce an acceptable fit.

**Separate completion check.** `--finish` continues the same run with seed-specific aims selected by offline search. The opt-in replay in `scripts/finish-patch.ts` uses rules orders. It extends digging and ramming past the far lip, frees a buried stone, mines seven more rough stones, makes 15 more cuts and uses spares. Four lifts (two replacements and two reorientations) and 27 more placements give 78 slabs in place. Both sizes reached 3.00 m with all 144,000 one-centimetre samples covered by stone or sand. No extra time is claimed. This shows one solution with precise targets. The casual script still struggles to fit small holes.

### Checks, failures and limits

- `npm test` passed 69 tests in two files, including grade, single and multiple cuts, both sides of the half-area limit, minimum width, convexity, no overlap, distinct layers, volume, stack order and limit, shrinking plants and exact replay. Production build, document sizes and 110 links, rules import and browser boundary checks passed. No observer or audio construction in the production bundle.
- Local Chrome at 1280×720 and 1024×768 with `node scripts/check-paving.mjs`. The fresh `--basic` run used pointer lock, keys, mouse and wheel with a controlled clock. Cleared, dug, rammed, mined, carried rough stone, loaded, interrupted and resumed hammering, moved the block, turned, laid, lifted and cut a slab. Verified hints and inactive key 6.
- At both sizes checked controlled scenes for the trim outline matching the laid vertices and flying chips, four pickups and a refused fifth, setting down one and dropping the rest on tool change, all six plant hits, joint slide, filling and reopening, and pressing the two high samples flat. No browser warnings or errors on passing runs.
- Inspected screenshots against the shallow-road picture and the paving reference. The road now meets the verge. The fixed aims still give straighter rows and some wider sandy pockets than the reference. Local evidence under `artifacts/fix17/` includes `road.jpg`, `road-narrow.jpg` (reference, above, verge, edge section and details), `trims.jpg`, `stacks.jpg`, `plants1280.jpg`, `plants1024.jpg`, PNGs in `screens/` and logs. Observer captures show implementation stamps.
- Early checks caught the shared spade bite slowing bank clearance. Separated it. A stroke centred on an exposed socket can still clip the rim. The check measures the floor at the centre. The first two-neighbour fixture slid clear, so moved the aim deeper to exercise both cuts. Tightened the bevel and extended sand under it after a close-up showed steps. Rechecked the captures.
- Whole-road player and `npm run test:roads` remain suspended and untouched. No whole-road timing, exhaustive solvability or supply proof, human completion time, other browsers, performance benchmark or director acceptance.
