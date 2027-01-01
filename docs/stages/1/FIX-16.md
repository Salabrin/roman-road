# Stage 1, fix round 16: packed irregular paving

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

This round replaces how paving works. Read it all before starting, and ask before building around anything unclear.

## Why

The director played **Stage 1 · 16** on 2027-01-01. He sent a screenshot of a stone refused on ground that looked ready, with two small lumps at the foot of the trench wall, and wrote:

> * The ratio of 1 stone: 1 tile is bad.
> * I'm imagining more of a mosaic road than square straight pavers. I want a bit of a placement puzzle with the top layer where you have to place the pavers correctly. Let's find some shapes that'll work for this. Then the idea is that one stone = several smaller tiles.
> * I don't like that the size of the stone in the hands and as raw materials is so different from the size of the placed tile
> I want the look to match roman roads, do we have a way to do irregular polygons but make sure they do have more than one possible orientation?

He then chose "D. Packed, sand fills joints" from the [shape mock](https://claude.ai/artifact/3hUuywNcJEzT9uUey5jmYW), and said "Good" to pressing small lumps flat under a laid stone. The decision row is [D51](../../DECISIONS.md). The look to aim for is the first picture of the mock: irregular polygons, tightly packed, pale sand in the joints.

![The look to aim for](FIX-16-look.png)

The director's screenshot of the refused stone, with the two lumps on the far edge of the outline:

![Refused over two small lumps](FIX-16-lumps.png)

## Part 1: lumps under a stone

1. **Pressed flat on laying.** When a stone is laid, lumps under it that cover a small share of its footprint (start with up to 15%) and stand no more than about 20 cm are pressed flat by the stone, with a puff of dirt. They do not refuse it. The 8 cm cap then applies only to ground that is really unfinished.
2. **Clean-up at the wall.** Round 14's clean-up also takes a small lump that lies against the foot of the trench wall or the road edge, when the rest of its surroundings are finished.

## Part 2: paving

### Slabs

1. **Splitting replaces dressing, at a mason's block.** The director asked whether tools should move to workbenches ("Just have a ton of tools on the player feels bad") and chose "A mason's block, movable" (D52). The hammer leaves the tool keys; key 6 is removed.
   - **The block** is a low, heavy stone block with the hammer resting on it, standing near the first outcrop at the start.
   - **Use.** Carry a rough stone to the block and click on the block to set it there. With empty hands, aim at the loaded block and hold the button: the hands take up the hammer and strike on its own rhythm, no timing. Releasing puts the hammer back. No menu.
   - **Result.** The stone comes apart in layers, so a slab has about the same outline as the stone it came from and is thin. Start with three or four slabs per stone, seeded, one sliding off beside the block with each blow after the first.
   - **Moving it.** When nothing is on it, the block is lifted and carried like a stone, at a slower walk, and set down on any fairly level ground. The hammer travels with it.
   - The ground tools (billhook, spade, rammer, pick) stay in the hands.
2. **Every slab is its own irregular polygon.** Convex, five to seven sides, no two alike, about 0.45 to 0.75 m across, made by the rules from the seed. A rough stone's outline should match the slabs it will give, so what you mine looks like what you lay.
3. **Same size everywhere.** A slab is the same size on the ground, in the hands and in the road. Nothing grows when laid. The 1.6 × 1.8 m pavers and their 18 cm snap are removed.
4. **Small stones.** A slab set on the block is split in two by the hammer, roughly in half across the line the player faces, down to a smallest size of about 15 cm. This is how the player makes a stone for a hole.
5. Slabs are lifted, carried one at a time, thrown and stacked as stones are now. Their physical shape may be approximated if exact polygons are costly in physics; say what you chose. Placement and fit use the true polygon.

### Laying

6. **Anywhere, any angle.** Holding a slab and aiming at the road shows its outline on the ground. Scroll or Q and E turn it freely, in steps of 15 degrees or finer. It may not overlap another laid slab or pass the road's edge.
7. **It slides flush.** On laying, the slab moves and turns a little (start with up to 20 cm and 15 degrees) so that its nearest edge sits against the nearest neighbour's edge or the road's edge, leaving a narrow joint. The outline shows the place it will end up, before the click.
8. **Ground.** The ground under the slab's own footprint must be ready, by the same rule as now with Part 1 applied. A small footprint needs only a small ready patch.
9. **Lifting.** A laid slab can be lifted again with empty hands, as now.

### Sand, holes and finishing

10. **Sand fills joints.** Any gap between laid slabs, or between a slab and the road's edge, that is narrower than about 6 cm fills with pale sand by itself once it is enclosed. It is seen to fill.
11. **Holes.** Unpaved ground enclosed by slabs and too wide for sand is a hole. It shows as bare earth, plainly different from sand. It is closed by laying a stone that fits, turned or split to suit.
12. **Progress.** A stretch of road counts as paved when its whole width is stone or sand with no hole. "Metres paved" reads that. The faster walk and dirt on paving work as now.
13. **Supply.** Rescale what outcrops and digging give so the road can always be finished with some to spare, counted in slabs. Say the numbers.

### Kept simple

- No scoring of how tight the packing is. No kerbstones. No mortar. No fixed pattern, no hint of where a slab "belongs". Nothing said to the player about Roman practice.
- One teaching line for splitting and one for turning a slab, first time only, in `src/words.ts`.
- Rules stay pure, seeded and replayable: polygons, fit, slide, sand and holes are all decided in `src/rules/`. Numbers in tuning.

The stamp for this round starts at **Stage 1 · 17**.

## Out of scope

Everything the earlier notes list. No change to digging, ramming, dirt, walking, mining or the pick. Sound stays off.

## Checks

By the director's instruction ([WORKFLOW](../../WORKFLOW.md)), whole-road runs are suspended: do not run or repair `npm run test:roads` or the whole-road automated player this round. Say which of them this change breaks.

- `npm test`: a stone is split only on the block; a loaded block cannot be lifted and an empty one can; a stone splits into the seeded number of slabs and their areas add up to the stone's; a slab cannot overlap another or pass the edge; it slides flush and never into overlap; a joint under the limit fills and one over it does not; a hole blocks progress and a fitted stone clears it; a slab splits in two and not below the smallest size; lumps under 15% press flat and larger ones refuse; exact replay holds.
- Build, doc check, rules boundary.
- Real controls at 16:9 and 4:3, a short run of each basic action: clear, dig, ram, mine, load the block, split, move the block, carry, turn, lay, lift.
- **A casual paving run**, not a careful sweep: prepare about three metres as a player would, then pave it. Report stones offered, refused and why, how many slabs it took, how many holes were left and how they were closed, and how long the paving took.
- Screenshots: the paved patch from standing height and from above, beside the mock's first picture; a rough stone, its slabs, and a slab in the hands, for size; the block empty, loaded, mid-blow and carried; the outline before a slide; a joint filling; a hole; the lump case from the director's screenshot, before and after laying.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

### Stage 1 · 17

Merged main through `4c32410` into the stage branch. Rules and tests are in `3c7bc76` and the integrated build is `c778dd7`. The stamp appends the checked-out commit at build time. No publication or PR.

**Director's clarifications.** Keep full-width layers. Vary their thickness to conserve the rough prism's volume. Cutting an existing slab conserves its area and thickness. Sand fills through 12 cm and the minimum cut is also 12 cm. Both are in tuning. These answers supersede the area test for layers and the two different gap limits above.

**Builder choices.** The block starts between the first outcrop and the road. Use hands (4) to load, hold to strike, release to put the hammer back. The first blow scores a rough stone, then one layer slides off per blow. A loaded slab takes one strike across the facing direction. A final chip that cannot be halved stays in hand. A cut too narrow from one side can require approaching from another side. The empty block moves at 58% speed and allows 8.5 cm of relief across its base.

- Seeded clipped corners and unequal chords give five to seven sides. Loose slabs use convex prisms in Cannon. Rough collision shapes and dirt masks use boxes. Fit tests actual slab polygons, including the projected outline of a tilted loose slab. The same metre-scale mesh is carried and laid. The top sits 8.8 cm above the bed, with excess thickness seated below it.
- Wheel or Q/E turns by 5°. Preview and order share the same fit test, including up to 20 cm of slide, 15° of turn and a nominal 3.2 cm joint. If there is no eligible flush alignment, a legal free aim stays put. A small lump can exceed 8 cm only up to 20 cm and only over at most 15% of the sampled footprint. Wall cleanup respects obstructions.
- Sand uses a 1 cm sampled mask and a 12 cm diameter disc to distinguish narrow channels from open earth. Sand rises over 460 ms. Lifting recomputes the local mask. Metres sum the full-width centimetre rows. Widths near the limit are subject to sampling. Matching limits do not guarantee that a particular cut polygon will fit an irregular opening.
- Supply uses actual layer area with a seeded 10–15% reserve per half, rounded up to whole rough stones. Digging still gives 1–4 per 3.6 m. On seed 42, 23 buried stones give 79 slabs and the outcrops give 367 and 348 slabs from 106 and 101 stones. Total 794 slabs, 195.79 m² against 172.8 m². Diameters were 51.3–74.5 cm and thicknesses 8.9–12.6 cm. This is a material budget, not proof of completing a road.

### Casual patch

Both Chrome sizes returned the same result from `scripts/patch.ts`. From seed 42 the script cleared, dug toward the shoulders, revisited conspicuous rises and rammed about three metres. It mined and split 13 stones, offered slabs at uneven aims, retried and used leftovers and 19 further cuts on the largest 20 enclosed gaps. It uses normal rules orders and elapsed time, with direct targets and estimated straight-line travel. This is a short simulation, separate from the mouse and keyboard check. Time starts after bed preparation and includes mining, splitting, travel, pickup and retries.

| Pass | Offers | Laid | Refused | Overlap | Edge | Time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Whole slabs | 50 | 39 | 11 | 5 | 6 | 7m 00s |
| Filling holes | 53 | 8 | 45 | 38 | 7 | 4m 34s |
| Total | 103 | 47 | 56 | 43 | 13 | 11m 34s |

No ground refusals. **The patch was not finished.** The first pass left 36 enclosed holes. Smaller pieces turned to fit and automatic sand closed five original holes completely. Some pieces divided larger openings. 32 enclosed holes remained. Bare ground in the first three metres, including open margins, fell from 3.59 to 3.17 m². Only 1 cm spanned the whole width, so the one-decimal HUD still read 0 m. Compared with the mock the joints and palette are close where slabs meet, but the casual run has many more exposed pockets. Hole fitting was the hardest part.

### Checks, failures and limits

- `npm test` passed 64 tests in 24.87 s. Includes both sides of the press limits, wall cleanup, block state and timing, exact replay, layer geometry and volume, splitting, stack and toss, true fit, road sides and ends, 11/12/14 cm joints, progress, filling and reopening a hole, dirt, speed and supply. Production build, document check (104 links), whitespace and rules boundary passed. Checked all 12 rules files for imports, browser, rendering, clocks and unseeded randomness. The production bundle contains no observer. A broad audio search matched Babylon engine getters. No audio context was constructed.
- Local Chrome at 1280×720 and 1024×768, `node scripts/check-paving.mjs` with WIDTH set and each of `--basic`, `--joint`, `--lumps`, `--patch`. The fresh start used pointer lock, mouse, wheel and keys with a controlled clock. Cleared, dug, rammed, mined, carried rough stone, loaded, interrupted and resumed splitting, moved the empty block, carried and turned a slab, laid, lifted and cut it again. Checked key 6 does nothing and both teaching lines, including no repeat on lifting. No browser warnings or errors on the passing runs.
- Separate controlled scenes reconstructed two high samples near the far lip from the director's picture. The offer succeeded and both flattened. The joint preview moved 4.52 cm and turned 6.64°. Click matched the preview vertices exactly, sand rose and lifting removed it. Inspected the captures beside both references. Local evidence under `artifacts/fix16/` includes `road-wide.jpg`, `road-narrow.jpg`, `block-wide.jpg`, `block-narrow.jpg`, `details.jpg`, original PNGs in `screens/` and run logs. Observer captures carry the implementation stamp.
- Early failures included mismatched vertex attributes on loading the block (added UVs), a test dropping stones beyond the map, a timeout on an enlarged pile and a joint test aimed at edges outside the turn limit. Changed the test sites and used a 30-stone outcrop for the quick depletion replay with the four-second sleep assertion. The spread-out full supply sleeps. In a separate stress probe mining all 106 stones from one outcrop into a single pile, one rough stone was still awake at 20 s and drifted about 2 cm between seconds 4 and 20. No mining or sleep tuning changed.
- By instruction, did not run or repair `npm run test:roads` or the whole-road player. Both depend on removed rectangle dimensions, point readiness and dressing APIs. The old stretch and capture scenes import that player too. Those TypeScript entries are excluded from the build. The old files are intact and `npm run check:view` now uses the short paving checks. No end-to-end road, whole-road timing, exhaustive hole solvability, other browsers, performance benchmark or human acceptance check.
