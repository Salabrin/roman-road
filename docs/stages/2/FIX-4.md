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

2027-01-01 · Stage 2 · 05 · gameplay commit `05274ed`. Built for director review.

### Fifty touching slabs

Measured before changing the game. `node scripts/lag.mjs <label>` builds a local timed copy, sets up a seed 42 closed line with a prepared bed and stock, and lays 50 slabs by orders. Headless Chrome then uses pointer lock and real mouse input to lift and relay slab 2024 eight times, 500 ms apart. No simulated clock. Each pair below is the lower median / maximum in ms between successive render completions across the 16 click frames.

| Window | Build 04 | Build 05 |
| --- | --- | --- |
| 1280 × 720 | 55.5 / 82.5 | 10.6 / 17.4 |
| 1024 × 768 | 53.0 / 72.0 | 11.4 / 16.5 |

- The old local joint rebuild alone cost 16.6 / 16.7 ms median at the two sizes, including 5.9 / 6.0 ms sampling progress. A ground-band mesh rebuild added 4.6 / 4.8 ms. The frame loop took another 28.9 / 26.6 ms including 3.7 / 4.0 ms redrawing joints. Paying took at most 0.1 ms. Only a line change rebuilds every slab for pay. No active loose bodies in this scene.
- Kept the 1 cm grid and disc tests. Accumulate interval endpoints, restrict proximity checks, cache section addresses and prepare one disposable neighbour mask after 120 ms of steady aim. A change invalidates it. An immediate click calculates it inline. Separate slab and plant meshes, update contact shade locally, skip unchanged ground uploads and redraw changed strips of sand on the following frame. Wait 60 ms into the lift to draw the outline. Orders still apply immediately.
- Before the aim cache the first lift still exceeded 20 ms. In the final timed run (`4a342ac`, before the cross-cut drawing adjustment) all 1,452 recorded intervals per window were under 20 ms, including preparation and the following frames. Lift maxima were 17.4 / 16.5 ms and relay maxima 17.1 / 14.4 ms. Idle medians were 5.9 ms before and 5.7 ms after. Local logs and raw samples are under `artifacts/stage2/` with prefixes `before05` and `releaseLag05`. These are local browser timings. GPU presentation and other machines can differ.
- Tests compare build 04 digests of the entire joint grid and ordered runs before, during and after lifting, with and without preparation. Both matched exactly. Paved length readings were 4.70 → 3.98 → 4.70 m and coins held at 56.

### Decisions and checks

- The director approved automatic feeding to the lip including the last slab, cutting the remaining lower sections after a high cut, and removing a grass crown and digging in the same spade stroke. I used alternating positions along the lip to leave room to fall. The slab starts slightly inclined with zero launch speed. One blow cracks only the active seam, the second releases it. Six slabs took twelve blows with a pause to watch the first settle, then continuous hammering. A slab cut across also cracked then parted in two.
- Seeded stems and forks carry the same geometry into fallen, gathered and thrown brush. I used plain colours, a height-sensitive blade sweep and collision samples on standing wood. The seed 42 high-then-low sequences at both sizes took 2 blows for tussock grass (2 pieces), 3 for rockrose (15 pieces) and 11 for lentisk including the trunk (7 pieces). These counts depend on aim. Crown removal also works from the planned side at a furrow.
- The dug stone already used one shape. Its apparent jump came from instantly moving closer to the eye. I interpolated position and rotation over 300 ms and lowered the carrying pose. Mesh dimensions were 0.59961 × 0.60000 × 0.55909 m with unit scale buried, free, carried and set down. Measured settled walking factors were 1 for empty hands, poles and brush, 0.9 dug, 0.85 / 0.75 / 0.65 / 0.55 with one to four slabs, 0.5 quarry and 0.4 bench. The rules test also checks easing and the multiplicative paving bonus.
- `npm test` passed 97/97. `npm run test:roads` passed 1/1 in 79.4 s with the timeout increased from 90 to 300 s. Fresh short bent contract, 1,356 orders, 117 placements, 6.88 m, 480 coins, cart and summary. Two of 70 casual offers refused at the edge. Exact replay includes plants, brush, block, soil, bed, loose stones, paving, slabs, joints and line. TypeScript and Vite passed.
- `scripts/check-paving.mjs --labour` used keyboard and mouse from a fresh start with a read-only observer and controlled clock at both sizes. Carried stone, quarry block and four-slab turns measured ±89.954° with zero roll and centred aim. Replayed all 743 steps per size on the uninstrumented production build with `--static --labour`. No browser errors or warnings. Reviewed local captures under `artifacts/stage2/static/` with width suffixes for `uncut`, `crack`, `part`, `fall`, `across`, `halves`, each plant whole/half/cut, `dug`, `lifting`, `dug-held` and `lowering`.

### Failures and limits

The old fixed shrub-distance assertion failed with asymmetric limbs. It now checks clearance against standing wood while walking. Early runs also caught missing mesh data, an invalid outline buffer, aim missing low stubs and the cross-cut test releasing before contact. Fixed and reran. The new gravity check initially assumed the slab landed in 450 ms, then assumed it had settled at 900 ms. It was still bouncing. The check now verifies tipping by 450 ms, falling below the bench by 900 ms and resting flat by 1,350 ms.

The pole bundle partly obscures the fallen rockrose in this route. Cut pieces can lie over one another. I did not check every seed or approach, rapid clicks without an aim pause for frame cost, the older standalone survey routes, other browsers or hardware, phone sizes, the hosted page or subjective feel. No whole-road timing or final bark and leaf surface work.
