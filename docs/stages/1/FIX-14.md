# Stage 1, fix round 14: no crumbs, and earth that looks packed

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 14** on 2027-01-01 and wrote:

> * Agreed about the fix, let's make it so a dig/temper can't leave a patch under a certain size loose and that'll help a lot (paving is still too hard)
> * Rammed ground being darker is very helpful but looks bad. I'm wondering if we can just have the dug layer a lot more uneven and then the compact layer a lot more even and if that will help. We can also do a difference in color but it should be realistic not turn colors completely like it does now.

"The fix" is the planner's reading of your measurement in round 13: stones were refused because lumps were left behind, not because the rule was strict. The decision row is [D49](../../DECISIONS.md).

## Changes

1. **A stroke or blow finishes small leftovers beside it.**
   - **Digging.** After a spade stroke, look at the ground around the cut, out to about a metre. Any patch that is still above the floor, is small (start with up to about 35 cm across), and is surrounded by ground already at the floor, is taken down to the floor by the same stroke. Its soil joins the stroke's throw. This also takes thin or small leftovers of landed dirt lying on the floor.
   - **Ramming.** After a blow, any small loose patch within about a metre that is surrounded by firm ground is firmed and flattened by the same blow. The same for a small shallow dent between prints.
   - **Not across obstacles.** A patch held by a plant or a stone is left alone until the plant or stone is gone, as before. A patch at the edge of undug ground is not "surrounded" and is left: this cleans up crumbs, it does not dig for the player.
   - **Seen happening.** The leftover visibly crumbles or presses flat with the stroke, with its own small puff, so the player sees why it went.
   - In the rules, at the moment of the stroke, deterministic. Sizes and distance in tuning.
   - Report, from the same kind of measured real-control runs as round 13: how many offers are refused now, and what the remaining refusals are.
2. **Paving rule.** Keep round 13's rule and the 8 cm cap the director chose. If the measured runs still show refusals from single lumps left in the middle of ready ground, say so and say what size they are; do not loosen the rule on your own.
3. **Loose ground much rougher, firm ground much flatter.** The difference must be readable from the shape of the ground alone.
   - **Loose** dug ground and landed dirt: strongly uneven. Clods of several sizes up to fist and head size, hollows between them, clear small shadows at any time, visibly crumbly. More relief than now by a wide margin, in the drawn surface and in the player's footing only if cheap.
   - **Firm** ground: very even. Flat, tight, almost smooth, with only faint traces of the round prints. No clods, no small shadows.
   - The boundary is where the roughness stops, sharp enough to follow by eye from standing height.
   - If the rules' loose relief has to rise for this, keep paving's readiness test working on the real floor and say what changed.
4. **Tone: packed earth, not paint.** Remove the dark grey-brown tone. Firm ground is the same earth as the loose floor beside it, only slightly darker and a little more even in colour, as soil looks when it is pressed tight and its crumbs no longer catch the light. A person should read it as the same material in a different state. Keep brown topsoil and the pale floor as they are.
   - Check the three looks side by side in light and in trench shade, and check the hardest pair, loose floor against firm floor, with the colour taken out (a grey version of the screenshot): they must still be told apart by surface alone.
5. **The teaching line** in `src/words.ts` goes back to surface words: brown means dig, rough means ram, flat means pave.
6. **Tests that take minutes.** `npm test` now takes six and a half minutes. Split it: `npm test` runs the quick rules tests in well under a minute, and a second script, `npm run test:roads`, runs the whole-road and long replay tests. Both must pass before you report. No test is dropped or weakened.

Pace: report the automated player's whole-road time and the split by job. The clean-up should give some time back; say how many cuts it saved. The stamp for this round starts at **Stage 1 · 15**.

## Out of scope

Everything the earlier notes list. No change to throws, mounds, walking, stones or outcrops. Sound stays off.

## Checks

The same rows as the notes so far, with these additions:

- Tests: a small lump surrounded by floor goes with a nearby stroke and its soil is conserved in the throw; a large lump does not; a lump at the edge of undug ground does not; a lump under a plant or stone does not; a small loose patch surrounded by firm ground is firmed by a nearby blow and a large one is not; exact replay still holds; the road can be finished from six seeds.
- Automated player: before and after, split by job, with cuts and blows.
- Measured real-control runs as in round 13, at both sizes: offers, refusals and their causes.
- Screenshots at 16:9 and 4:3, from standing height and from above, in light and in trench shade: loose floor beside firm floor; the same in grey; the three looks side by side; a leftover lump before and after the stroke that takes it; a loose patch before and after the blow that firms it.
- Play through the real controls: dig, ram and pave three metres without deliberately tidying, and count refusals.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

2027-01-01 · `stage/1-one-tile` · **Stage 1 · 15** plus the build's short commit. Merged origin/main 0d2e400 in 4b16738. Rules and tests in eed360a, view and control checks through 67d2421. STATUS, DECISIONS, DESIGN and ROADMAP match main. LEARNINGS unchanged.

### Paving through the real controls

**9 of 18 refused on the three routes repeated from round 13**, compared with 7 of 18 measured then on build 13. The additional 4:3 run with missed blows makes **12 of 24** across the four runs below. No relaxation of the paving rule. These are matched routes and cleanup budgets, not identical ground or a human play sample. Round 13's measurements were made *before* its throw, mound, walking and paving changes.

Local Chrome, fresh starts, actual keyboard and mouse events with a controlled clock. Swept left to right across 3.6 m, threw to the right, returned to remaining traces up to the stated budget, then made one ramming sweep. The missed-blow route skipped the third and eleventh stamps. Offered stones at all six positions and checked whether the stone stayed in hand. The opt-in observer measured the snapped footprints before the clicks.

| Window | Trace budget | Ramming | Offers | Refused | Samples over 8 cm in the three refusals |
|---|---:|---|---:|---:|---|
| 1280×720 | 155 | Full sweep | 6 | 3 | 22/550, 63/525, 292/550 |
| 1024×768 | 185 | Full sweep | 6 | 3 | 22/550, 27/525, 176/550 |
| 1280×720 | 175 | Two omitted | 6 | 3 | 22/550, 40/525, 192/550 |
| 1024×768 | 175 | Two omitted | 6 | 3 | 22/550, 40/525, 192/550 |

- In each run the near row fitted. All three far offers reported shallow, all exceeded 8 cm and only the rightmost was also below 70% ready. The left had incomplete excavation around the still embedded find (45.6 cm maximum error). The middle had incomplete cuts and redeposited soil (25.7–28.3 cm). At the right the error reached 47.7 cm with up to 43.4 cm of landed soil. None failed on firmness alone. The two missed blows left loose areas but both affected near offers fitted.
- **No refusal solely from a single isolated lump.** Each failed footprint included defects connected to the unfinished stretch. The middle offer also included an isolated 37.5 × 30 cm area at 8.41 cm maximum on the 185 route and a 37.5 × 37.5 cm area at 12.81 cm on both 175 runs. These extents include one sample width and exceed the 35 cm cleanup limit. These measurements count connected unready ground, including loose margins. Removing those spots alone would still leave other blockers.
- **Without targeted tidying**, worked outwards to both verges with fixed overlapping passes, 39 cm spacing across, 26 cm along, three stroke cycles per aim, continuing just beyond the find at 3.44 m. Lifted the find, rammed a single regular sweep, mined five and paved 3.6 m. **0 of 6 refused at each size.** No trace locations guided the passes. This was thorough, not a minimum-stroke route. A first wider-spaced pass got 5/6, leaving a little soil on the buried stone even when extended past it. Closer regular spacing exposed it. The measurements show that sweep coverage and where dirt lands still matter.

### Pace

`npm run bot` on seed 42 before and after. All 36 m completed with 60 first-time fits on each run. **292 cuts saved** (2,433 to 2,141), 264 blows both times. Orders fell from 3,030 to 2,738. Simulated time fell **2:51.21**, from **38:35.31 to 35:44.10**. Same four 9 m stretches and route, no adjustment to pace.

| Simulated seconds | Build 14 | Build 15 |
|---|---:|---:|
| Clearing | 50.40 | 50.40 |
| Digging | 873.14 | 769.48 |
| Lifting | 116.20 | 116.20 |
| Mining | 75.84 | 75.84 |
| Carrying | 257.58 | 257.89 |
| Ramming | 195.46 | 195.46 |
| Laying | 84.00 | 84.00 |
| Walking | 662.69 | 594.83 |
| Total | 2315.31 | 2144.10 |

### Decisions and checks

- Finish connected components at impact, before launching the load. Count diagonal connections and use the larger horizontal span including one 7.5 cm sample width. The whole patch must fit within 35 cm and the 1 m circle. Reject components extending outside the circle or off the road, against unfinished ground, or held by roots, embedded or loose stone or paving. Add the actual cut and cleared cover to the same throw. A blow closes small loose gaps and removes raised rims without digging or compacting landed dirt. Each completed patch sends its centre to the view for a separate puff.
- Kept physical relief, walking, throw and mound tuning, stone supply and paving unchanged. Draw extra height on the loose floor, plus a procedurally generated map of clod slopes and shadows at three scales on loose soil and deposits. Firm earth uses the same pale material with 8.5% less base brightness, reduced grain and faint print edges. The crisp transition comes from losing relief and local shadows. The teaching line now says “Brown means dig, rough means ram, flat means pave.”
- `npm test` **56/56 in 12.33 s**. `npm run test:roads` **13/13 in 404.09 s** while browser checks were also running. Moved the 12 ordered and scattered completions from six seeds and the long exact replay to their own file. Retained all 64 prior tests. Five additions cover conservation with landed dirt, small vs wide or distant patches, incomplete edges, plants and stones for both tools.
- At both sizes inspected colour and greyscale captures from standing height and above, in daylight and by the shaded lip. Loose and compact ground were distinguishable by the clods and hollows alone. Inspected the three materials, a separate lump and loose patch before and after the nearby work, and puffs at contact. The patch fixtures set up two known 3 × 3 sample defects 82.5 cm apart in a prepared bed. Actual pointer input operated the tool. Checked the off-centre patch changed in the rules and that the puff centre matched. Local evidence in `artifacts/fix14/` includes `ground.jpg`, `patches.jpg`, `above.jpg`, `controls.jpg`, `screens/`, `static/`, `live/` and the measured offer logs. Development captures carry the then-current HEAD stamp.
- The separate single-verge control run at each size included collecting, mining, paving out of order, lifting and replacing, walking the three surfaces, covering and cleaning paving, moving the bank 2.02 m along the verge and dropping a stone by switching tool. Both nested static replays reached 3.6 / 36 m at both sizes (4,189 events on the fixed sweep and 8,553 on the full route). Played 61 seconds of the opening in real time at 1280×720 with right-drag controls. Checked free placement, six refusal causes and a valid outline, glance poses, fallback controls, resizing and held-part bounds, finished road, soil beyond the ends and the ten and thirty load banks.
- Build, docs and whitespace checks passed. HTML, CSS and JS only. No unexpected requests, warnings, console errors or audio contexts in passing checks. Frame intervals below are from 300 real-clock frames per run after the other browser sessions closed. Continuous digging with soil landing covered 18.1–18.9 m, and walking the completed road covered 22.5–23.8 m with seven spares and both outcrops exhausted.

| Window | Action | Median ms | p95 ms | Worst ms |
|---|---|---:|---:|---:|
| 1280×720 | Dig | 17.2 | 34.2 | 51.4 |
| 1024×768 | Dig | 17.2 | 34.3 | 45.7 |
| 1280×720 | Walk | 17.1 | 22.9 | 34.4 |
| 1024×768 | Walk | 17.1 | 33.8 | 40.1 |

### Failures and limits

- The positive cleanup cases failed before implementation. A first shaded rammer capture hit the approach instead of the floor. Moved the setup inside the trench and aimed back at the lip. A thin line appeared across a mesh boundary because a strip read its neighbour's stale draw data. Both now read the shared bed samples directly. Rechecked the screenshots and measured offers and replayed the controls on the corrected static build.
- The fixed sweep succeeds with dense overlap. The limited trace runs still leave substantial rear-row work. There is no claim that casual paving is easy yet. The new clods are visual relief and do not change the player's footing or the 8 cm measurement. Long digging frames remain, with a slower p95 than the prior round's roughly 23 ms. The earlier concurrent checks also reached 51.6 ms.
- Did not hand-play the whole 36 m, measure human pace, check other hardware or browsers or test the hosted page. No publication or PR. The director's judgment on visibility, the packed tone and how easy paving feels is still pending.
