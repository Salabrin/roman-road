# Stage 2, fix round 4: real splitting, real plants, weight

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director played **Stage 2 · 04**. His words, the research and the planner's reading of the code are in [play notes 2](PLAY-2.md). He approved the proposals there (D59). His rule for this round: "Things should stay their size unless altered by the game mechanics."

## Changes

1. **Lag when moving laid slabs. Measure first.**
   - Reproduce: lay about fifty slabs touching each other, then lift and relay slabs in the middle. Record frame times and find what takes the time before changing anything. Suspects, unproven: the joint recompute around a slab, the recompute of every slab's joints when pay changes, the physics ground refresh, the joint redraw.
   - Fix the cause. Target: lifting or laying a slab among fifty adds no frame longer than 20 ms on your machine. Results must be identical; exact replay holds.
2. **Splitting, one seam at a time.**
   - The block lies on the mason's block with no marks on it.
   - A hammer blow opens a crack along the next seam from one end: an uneven line running part of the way round the block. The next blow runs it through.
   - The freed slab leans away from the block and drops beside it under its own weight, by physics. It is not pushed out. Chips and dust at the crack.
   - The rest of the block stays whole and unmarked until its next seam is worked.
   - Two blows per slab. Holding the button keeps hammering.
   - Split faces are rough, not flat planes; slab outline and thickness for paving stay as now.
   - A slab split again across (the existing cut) follows the same two beats: crack, then part.
3. **Plants built from limbs, after real plants.** Replace the three kinds with:
   - **Tussock grass**, about 0.8 m tall and 0.7 m across: one dense clump of blades from one crown. One plant. A low sweep cuts it near the base and it falls as one sheaf; a high sweep cuts only what is above the blade. A low crown remains and comes out with the spade as now for small roots.
   - **Rockrose**, about 1 m tall and across: eight to twelve thin stems from one base, small leaves. A sweep severs the stems the blade passes through.
   - **Lentisk**, about 1.5 m tall and 1.8 m across: a short trunk, four to six thick branches that fork, dense dark leaves. A blow severs one branch where it is struck, thick ones taking two blows; the trunk last, leaving the stump as now.
   - Each plant is generated from the seed with its own limbs; no two alike, none symmetrical.
   - What falls is the severed limb itself, the same shape and size it had on the plant, lying where it falls. Gathering and throwing brush work on those pieces.
   - The number of blows follows from the limbs. Report blows per plant kind.
   - Collision follows the standing limbs. Paving and digging rules around roots stay as they are.
   - Leaf and bark surfaces are being worked on separately; use plain realistic colours and keep the materials easy to swap.
4. **Picking up.**
   - Anything lifted travels from where it lay to the hands in about 300 ms, turning into its carried pose; the reverse when set down.
   - Carried stones sit lower in view so they do not fill the screen.
   - Check in metres that a dug stone is the same size buried, loose, in the hands and set down. If it is not, that is a bug: fix it and say what it was.
5. **Encumbrance.** Walking speed is multiplied by a factor from the carried load, in the rules, in tuning:
   - a dug-up stone: 0.9;
   - one slab 0.85, and 0.1 less for each further slab (four slabs 0.55);
   - a quarry block: 0.5;
   - the mason's block: 0.4;
   - poles, brush, tools: 1.
   - The paving speed bonus still multiplies. Speed changes ease in as now. The view shows the weight: a slower, heavier step.
6. **Road test time.** `npm run test:roads` failed once at its 90 s limit on the planner's machine. Shorten it or give it room so it passes with a wide margin on a slower machine.

The stamp for this round starts at **Stage 2 · 05**.

## Out of scope

Layout, pay, ground work, mining. No new tools. No whole-road timing.

## Checks

- `npm test` and `npm run test:roads`.
- Tests: the lag fix leaves joints and pay identical to the old results on a fixed scene; a block shows no seam before the first blow, one crack after it, one slab free after the second; the freed slab has no added speed; each plant kind has its limb counts and sizes in range and differs by seed; a blow severs exactly the limbs it crosses; severed pieces keep their dimensions; a stone's dimensions are equal in every state; each load gives its speed factor; exact replay holds.
- Real controls at 16:9 and 4:3: the fifty slab scene with frame times before and after; split a whole block; clear one of each plant high and low; dig, lift, carry and set down a stone; walk with each load; the 90 degree turn check while carrying.
- Screenshots: a block unmarked, cracked, and with one slab fallen; each plant whole, half cut and cut, with its fallen limbs; a stone on the ground and in the hands from the same spot.

## Recording

Write results in a "Results" section at the end of this file, with the lag cause and measurements, your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
