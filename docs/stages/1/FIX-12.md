# Stage 1, fix round 12: dirt that lands

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 12** on 2026-12-31 and wrote:

> * We should be more forgiving of smaller bumps when it comes to placing tiles, whether it's dug patches or leveled patches, it's too hard to get it right now
> * At this speed to ramming the hot spot needs to be in the later half of the bar, it's too hard to hit now
> * The digging speed is too high, reduce by ~20%
> * Let's get rid of the sounds for now
> * Let's have dug dirt fly in a direction and speed that are relevant to where the player is instead of a fixed spot, we should allow this dirt to cover tiles, previously dug areas, other dirt, etc.

The decisions are [D46 and D47](../../DECISIONS.md).

## Changes

1. **Thrown dirt is real (D46).** This replaces the fixed heaps and the rule that dirt is only drawn.
   - **The throw.** The soil a stroke removes leaves the spade as a few clumps, thrown the way the player is working: forward along the line from the player through the cut, carrying on past it. Distance and spread come from tuning and the seeded source; start near two to three metres with some scatter. If the player is walking, their motion carries into the throw. The player aims the dirt by where they stand and face.
   - **The landing.** Each clump lands in the rules as loose soil, raising the ground where it falls, and then settles by the slumping already built. Soil is conserved: what is cut is what lands.
   - **Anywhere.** It may land on untouched ground, on ground already dug (which is then no longer at the floor and shows brown again), on rammed ground (which is then covered by loose soil), on loose stones (which are buried to the depth it lands), on other thrown dirt, and on laid paving.
   - **The verges.** Dirt must be able to land beside the road, since that is where a sensible player throws it. Extend what the rules track far enough onto both verges to hold it, at whatever resolution is cheap, and say what you did. Dirt thrown beyond that falls at the edge. The verges still cannot be dug, rammed or paved.
   - **On paving.** Dirt on a paving stone lies on top of it and hides it. The stone stays laid and still counts as paved. The spade removes dirt from paving without harming the stone. A stone with dirt on it cannot be lifted until it is cleared, and it does not give the faster walk.
   - **Outcrops and plants** stop dirt: it piles against a rock and around a plant.
   - **In flight** the clumps are seen flying and landing, with the small view-only clods of round 11 around them.
   - **Remove** the fixed heaps, their spacing and the clod that flew to them.
   - The automated player throws its dirt onto the verge and must not bury its own work.
2. **Forgiving paving (D47).** A stone is accepted when most of the ground under it is at the floor and firm, and what is left over is only a small bump or hollow or a small loose patch. Start with: at least 85 percent of the footprint's samples ready, and no sample more than about 5 cm off the floor. Laying the stone presses those remains flat under it. Numbers in tuning; say what you chose and how many more placements in the automated run succeed first time. The outline stays honest: solid whenever the stone would be accepted.
3. **A later green zone (D47).** The green zone always starts in the later half of the bar. It still moves every blow and still cannot be hit by a tap.
4. **Slower digging (D47).** The spade's rhythm is about 20 percent slower: from 285 ms a stroke to about 355 ms, with the beats inside it scaled to match.
5. **No sound (D47).** Remove every sound from the build for now: blows, knocks, landings, the pick. Keep the code path simple to restore; do not leave silent audio nodes running. Feedback that leaned on sound must still read by sight: the rammer's bounce on firm ground, the spade stopping on the floor and on a stone.

Pace: report the automated player's whole-road time and the split by job again. It will rise; do not tune it back down this round. The stamp for this round starts at **Stage 1 · 13**.

## Out of scope

Everything the earlier notes list, and also:

- Carrying dirt, barrows, tipping, or any job for moving dirt other than the spade.
- Dirt that harms or loosens laid paving or firm ground beneath it.
- Digging the verges.
- Any new sound.

## Checks

The same rows as the notes so far, with these additions:

- Tests: soil is conserved across a stroke and its landing; the throw goes the way the player faces and further when moving that way; dirt landing in a dug hollow raises it and it must be dug again; dirt on rammed ground lies loose on top and the firm ground beneath is unchanged once it is removed; dirt on paving leaves the stone laid, blocks lifting and is removed by the spade; a loose stone can be buried and dug out; dirt lands on the verge and stays; a stone is accepted over a small bump and refused over a large one, and the bump is flat afterwards; the green zone always starts past the middle; exact replay still holds across different frame batches; the road can be finished from six seeds.
- Automated player: before and after, split by job.
- Screenshots at 16:9 and 4:3: clumps in flight; a mound built by ten throws onto the verge; dirt thrown into a dug hollow; dirt lying on paving, and the same stones after spading it off; a stone accepted over a small bump, before and after; the bar with the green zone late.
- Play through the real controls: dig a three metre stretch throwing to one verge, then deliberately throw onto your own paving and clean it off.
- Speed while digging continuously with dirt landing. Report median, slow end and worst frame.
- Confirm no audio context is created and the built files add no image or sound files.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

2026-12-31 · stage/1-one-tile · **Stage 1 · 13**. Merged origin/main (891fd93) in fbf7d6c. Rules and tests in e122075, game and further checks through f729bf3. The stamp adds the short commit of the build. STATUS, DECISIONS, DESIGN and ROADMAP match main. LEARNINGS unchanged.

### Pace and first placements

`npm run bot`, fresh seed 42, 36 m, all 60 stones. **31:10.40** after, **20:36.99** before. No attempt to shorten the time. The player sent 2,417 orders including 1,820 cuts and 264 green blows, previously 2,121 orders, 1,524 cuts and 264 green blows.

| Simulated seconds | Build 12 | Build 13 |
|---|---:|---:|
| Clearing | 50.40 | 50.40 |
| Digging | 437.34 | 655.52 |
| Lifting | 116.20 | 116.20 |
| Mining | 75.84 | 75.84 |
| Carrying | 131.90 | 260.44 |
| Ramming | 167.04 | 195.46 |
| Laying | 84.00 | 84.00 |
| Walking | 174.27 | 432.53 |
| Total | 1236.99 | 1870.40 |

- The four 9 m stretches, sweep spacing, green-centre aim and mining batches stay. The player now moves to aim across the road, angles throws past outcrops and waits for landings before finishing a pass. It keeps finds behind the start so they cannot get buried in either bank. This is a long carry. Loaded travel and putting finds down count as carrying. Walking is empty-handed. The time includes that new route, ideal aim and straight approaches. It is not a human play time.
- **0 additional first-time acceptances**. Both builds laid 60/60 first try. Compared both thresholds on the same samples before the final individual ramming touch-ups too, 60 vs 60. The bot digs all traces and aims every green blow perfectly. The bump check below shows the difference when the player leaves a rough spot.
- A first route took 1762.93 s (2,448 orders, 1,851 cuts). It failed other seeds against an outcrop. Angling around rocks took 1958.36 s (2,562 orders, 1,965 cuts) but three throws fell short. Restricted crossing the centre to within 0.19 m from the middle, then checked every clump's destination and checked that no finished paving was buried. The final time above is the rerun with those checks.

### Decisions and changes

- **Director clarification this round.** A loose stone can be picked up by any visible part. A completely buried stone must be uncovered. On a verge the spade may clear just the dirt directly over a stone. The verge itself and the rest of the bank are protected.
- Four seeded clumps per successful stroke, 2.65–3.05 m forward from the cut with up to 0.32 m lateral scatter and 0.38 s of the player's velocity. Flight takes 90–110% of 510 ms after the cast. Rocks and live roots intercept the path. Each landing spreads over a 0.28 m radius, normalized over available samples including at edges. Fixed heaps and their collisions are gone. The outcrops no longer align with heap boundaries. Both use their catchment's lookahead minus the seeded offset.
- Kept the bed and added a loose layer at 7.5 cm pitch over 12 × 36 m, including 3.6 m on each verge. Clamp at the outer edges. Use the same 10 ms stepping and loose angle for downhill transfers. Separate depth and support preserve the surface underneath, including the firm bed and laid stones. Collision samples for stones on the verges use 15 cm spacing. A moving or lifted stone leaves the dirt behind. The view interpolates the changed patches and draws clumps from the rules' flights, plus the existing small cosmetic clods.
- Dirt on a slab leaves its progress intact, blocks lifting and removes its walking boost until cleared. A stroke can sweep a thin trace off the same slab from just beside that trace. Placement and outline share the 85% ready and 5 cm maximum error tests. Press the remaining samples flat and firm only inside the accepted footprint.
- Green starts at 51–78%, width 20%, still moves by at least 13 percentage points. Meter and blow times unchanged. Spade cycle 285 → 355 ms, contact 124 → 154 ms, lever 184 → 229 ms, cast 235 → 293 ms. Removed the audio unlock, synthesis and event calls. No silent nodes.

### Checks and observations

- `npm test` passed **56/56**. Includes conservation in flight and after landing, motion and direction, interception, edge clamping, hollows, covered firm ground, paving, verge and road stone burial and recovery, bumps, green bounds, pile sleep and exact replay over irregular frame batches. All six seeds finished in order and scattered (12 roads), with the supply checks and a lift and replacement.
- Local Chrome at **1280×720 and 1024×768**. Used the opt-in observer to aim real mouse and keyboard events with a controlled clock. Worked left to right across 3.6 m throwing to the right, lifted a find, rammed, mined five and laid six out of order, including lifting and replacing one. Turned back and threw onto the paving, then spaded it off. Confirmed dirt on laid stones, then zero soiled stones with six still laid. Also played 64 s in real time with right-drag at 1280×720, including a sideways moving throw onto the verge.
- Inspected both sizes. Local evidence in `artifacts/fix12/screens/`, `static/` and `live/`. The flight crosses the view, ten throws form a bank with several pointed peaks, fresh brown soil interrupts the pale bed and hides part of a slab, and the grey joints show again after cleanup. The placement preview has a solid outline over the edge of a 2.43 cm bump. Clicking flattened the part under it to zero, leaving the outside part visible. The green band starts right of centre. The ground fixtures and ten-throw bank were prepared with orders. The paving cleanup used the normal controls from the start.
- Checked spade recoil at the floor and stone, and rammer bounce on firm dirt, with captured poses and a check of the glance flag. Inspected the prior ground views, six refusals, solid outline, free placements, finish line, sandbox drag controls and resizing through the six prior window shapes. No projected held-part clipping. A dirty slab cannot be lifted even at its visible edge.
- **Frame intervals** in ms from 300 distinct animation frames per run with the real clock. Held dig while walking 16.4–17.7 m with soil landing. Also walked about 22.8 m with both outcrops exhausted, 60 stones laid and seven spare.

| Viewport | Activity | Median | p95 | Worst |
|---|---|---:|---:|---:|
| 1280×720 | Dig | 17.1 | 23.2 | 39.9 |
| 1024×768 | Dig | 17.1 | 22.5 | 28.6 |
| 1280×720 | Walk | 17.1 | 22.9 | 33.9 |
| 1024×768 | Walk | 17.1 | 22.9 | 23.3 |

- The first digging sample had a 67.2 ms worst frame. An intermediate run measured 17.2 / 23.0 / 34.4 at both sizes. The table gives the final digging reruns and the earlier finished-road walking runs. Occasional longer frames remain.
- `npm run build` and `node scripts/check-docs.mjs` passed. The static build contains HTML, CSS and JS only. Instrumented browser audio constructors before loading and observed zero contexts. No console errors, warnings, external requests or WebAssembly requests in the passing runs. Babylon retains optional audio accessors and decoder references, with no game synthesis or downloaded media.
- Replayed 4,189 input, clock and capture events against the ordinary nested static build at 1280×720, 1024×768 and 1920×1080. Each reached 3.6 / 36 m. Inspected the cast, the dirty paving and the clean stretch in each run.

### Failures and limits

- The first extended collision grid doubled up flat ground, disturbed a sleeping stack and timed out mining checks. Kept the flat supports and added the coarser verge field only in changed stretches. Soil next to a buried stone could lever it up. Excluding the support and its immediate edge from the raised collision surface fixed that test. A missed function rename failed two focused tests and was corrected before the full run. A replay of the earlier inputs against the changed soil rules only paved 2.4 m. Already by cleanup stroke 10 the new run needed a different aim. Recorded fresh inputs from the final game code.
- The initial controls run left 7 mm of dirt at an edge. Sweeping from the dirty slab and aiming closer to the edge cleared it. The ten-throw fixture initially counted an attempted cut against rock. It now counts successful strokes. The first bump capture aimed at a different footprint because of the starting pitch, then a few millimetres of aim changed the number of samples inside. Repeated at a measured accepted aim and checked the actual footprint after the click.
- The tall banks can look quite pointed. Clumps can overlap in flight. The highlighted slab is bright and the held stone can obscure the nearest outline segment. The height grid approximates loose stone tops and cannot represent cavities. I did not hand-play all 36 m, time a human, test another machine, GPU or browser, or check a hosted build. No publication. The director still needs to judge the throw, cleanup and pace.
