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

2026-12-31 · stage/1-one-tile · **Stage 1 · 12**. Merged origin/main at 235076d in e18d2ab. Rules, tests and automated player in c3d7ad6, running game checked through 17cf8bb. The stamp appends the checkout's short commit. STATUS, DECISIONS, DESIGN and ROADMAP match main. LEARNINGS unchanged.

### Whole road

`npm run bot` finished 36 m from seed 42 in **20 min 36.99 s** of simulated play, 37 s over target. 2,121 orders, 1,524 cuts, 264 green prints and 60 stones laid.

| Job | Seconds |
|---|---:|
| Clearing | 50.40 |
| Digging | 437.34 |
| Lifting | 116.20 |
| Mining | 75.84 |
| Carrying | 131.90 |
| Ramming | 167.04 |
| Laying | 84.00 |
| Walking | 174.27 |
| Total | 1236.99 |

The bot works four 9 m stretches, clears 3 m ahead, sweeps back and forth and returns for traces. Maximum spacing is 0.48 × 0.57 m for digging and 0.69 head diameters for ramming, rounded down to fit. It sets finds along the verge, mines up to three stones per held run and lays three abreast. Carrying includes walking with a stone and setting finds down. Walking counts empty hands only. Travel uses straight approaches in 10 ms steps with the paving boost. This assumes precise aim during recovery, the middle of each green zone, no searching or detours, 0.9 s per cut of a plant, 0.75 s to change to spade or rammer, 0.9 + 0.75 s around each mining run, 1.4 s per lift or placement. Human pace remains open.

| Run over 36 m | Orders | Cuts | Prints | Seconds |
|---|---:|---:|---:|---:|
| Build 11 rerun, previous timing model | 680 | — | — | 1256.9 from 125.69 per 3.6 m |
| First wedge and head | 2445 | 1776 | 336 | 1509.33 |
| Larger bite and print, faster beats | 2126 | 1529 | 264 | 1286.71 |
| Hold pick across successive stones | 2121 | 1524 | 264 | 1236.99 |

The last change was to the player script only. Mining fell from 115.44 s to 75.84 s. The prior build reported 139.22 s of loaded travel alone.

### Choices and tuning

- 144 → 36 m, five → two outcrops. Same 4.8 m width, 64 intervals across, 1920 → 480 along. Same 7.5 cm rules grid, no voxels. Cache blocks 64 → 32 rows so a local change rebuilds less. Kept heap spacing 4.8 m, counting the last partial span for eight heaps.
- One to four buried stones per 3.6 m. Each 18 m catchment gets the balance of its share from a rock at the last heap boundary within the 14.4 m lookahead minus the seeded offset. This keeps the rock clear of the heap. Total 66–69 for 60 needed, with enough reachable to pave up to each new source. Seed 42 has 23 buried and 24 + 20 in the rocks.
- Replaced 1.46 m radius / 0.98 m core / 0.12 m cut with a wedge oriented away from the stance. Trial 0.56 × 0.88 × 0.28 m, final **0.58 wide × 0.98 long × 0.31 deep**. A near ramp, steep far side, seeded edge variation up to 11%, two strokes at centre to the unchanged 0.42 m floor. Reserve up to 0.034 m of lip on uncut edges from removed volume before sending the rest to the heap. Loose relief 0.095 → 0.064 m.
- Settle changed samples against eight neighbours every 10 ms, by volume including half and quarter areas at boundaries. Loose 64°, firm 76°, tolerance 0.00001 m. This lets a steep face survive while the sharpest edges fall in. Leave blocked ground alone.
- Replaced 1.76 m radius / 1.4 m core and 0.52 m square head with a round head, trial 1.12 m, final **1.20 m diameter**, rim 0.014 m. Six overlapping passes across the road let the player see individual prints without hundreds of extra blows. Two ordinary blows or one green. Overlapping rims leave faint arcs.
- Times in ms, old → trial → final. Stroke 550 → 320 → 285, contact 245 → 140 → 124, lever 365 → 210 → 184, cast 455 → 265 → 235. Meter 1000 → 700 → 620, green strike 165 → 165 → 126, green beat 350 → 350 → 265. Ordinary blow and zone widths unchanged. Paving adds one third to 3.4 m/s, reaching 4.53 m/s over 170 ms and easing back on exit.
- Aim ticks moved from 0.235 to 0.162 m off centre, 0.042 × 0.026 × 0.24 → 0.026 × 0.014 × 0.13 m, clearance 0.044 → 0.024 m. Raised rammer (0.38, 0.55, 1.64) → (0.46, 0.64, 1.92), 24 sides, apparent head scale 0.62 near the hands to 1 at contact.
- Eight cosmetic clods per bite, cap 72. Trial size 0.045–0.120 m reduced to 0.033–0.088 m. Travel 0.36–0.69 m, arc 0.19–0.42 m, flight 255–415 ms then roll the last 18% over 220 ms. Fade over the last 760 ms of 5.2 s, retire on paving or a height change over 2 mm. Kept the heap throw, sizing it against the new bite volume.
- View only, cubic B-spline interpolation on a 3× denser mesh (2.5 cm) with per-pixel gradients from 4 × 4 samples. Code generates 256 × 256 grain, projected on three axes so steep walls keep their detail. No change to the rules' samples for shading.

### Checks

- `npm test` passed **49/49**. Includes the seeded outline and its counterexamples, stance, two-stroke floor, blocked samples, local slumping, mass and angle limits, ordinary and green footprints, speed on and off paving and exact replay across different frame batches with moving stone and settling soil. Six seeds finished through orders both sequentially and scattered (12 full roads), including the reserve and reachable supply checks, removal and replacement. No tile references in src, scripts or tests.
- Local headless Chrome at 1280×720 and 1024×768. The opt-in observer guided real mouse and keyboard input under a controlled clock. Cleared, dug, lifted one find, rammed, mined five, tried unready ground, laid six out of order, lifted and replaced one. **3.6 / 36 m**. Replayed 1,907 input, clock and capture steps on the ordinary nested static build at both sizes and 1920×1080. Seven landing tones counted each time. Checked sandbox right-drag fallback and separately played the opening in real time with pauses, including a moving dig and release and automatic blows.
- Inspected all 32 ground captures below including full-size detail. Standing view and looking down at the feet (pitch 1.56), at both sizes. The opt-in `--ground` scene uses orders for the soil, positions the camera and replays cosmetic scatter for capture. Local files under `artifacts/fix11/screens/`, with `-stand` and `-above` suffixes. Static play in `static/`, real-time samples in `live/`.

| Scene | Terrain triangles or grid steps in any of the four views? | Observation |
|---|---|---|
| bite | None seen | Short ramp and irregular shoulder. The face has rounded corners. |
| three | None seen | The pale boundary has a short straight diagonal. It does not continue as a mesh edge or repeat. |
| hole | None seen | Sides grade down to the lumpy floor. Clods at the rim and inside. |
| print | None seen | Flat disc with a slightly wavy rim. |
| prints | None seen | Overlapping arcs are faint but distinguishable from adjacent rough soil. |
| looks | None seen | Brown bank, pale rough centre and pale flat patches. The flat patches are near the lower corners looking down. |
| layers | None seen | Brown bands lighten down the face. The repeated cuts leave a fairly square hole. |
| buried | None seen | 48.8% exposed. The highlighted stone itself is still a bright box. |

Also inspected the three looks from farther back, plant protection, partial work, first stone near 30%, 49%, release and rest, all six dashed refusals, solid outline, free and flush paving and the finish line. Release and rest look much alike. The existing rectangular boot marks, faceted hands and rocks remain visible. Checked opening, five tools, raised bar, mid-dig and carried stone while resizing through 1280×720, 1024×768, 1280×800, 900×900, 2560×1080, 1920×1080 and back. No misplaced HUD or clipped tool seen, zero projected bounds failures. The carried stone can still hide the nearest outline segment.

### Frame intervals

300 distinct animation intervals per run on this machine, real browser time. Held dig while walking on cleared ground for about 18 m. Walked about 22.6 m on the finished road with 60 stones down, both outcrops exhausted and seven loose stones.

| Chrome viewport | Activity | Median ms | p95 ms | Worst ms |
|---|---|---:|---:|---:|
| 1280×720 | Dig | 17.2 | 22.9 | 34.4 |
| 1024×768 | Dig | 17.1 | 22.9 | 39.5 |
| 1280×720 | Walk | 17.1 | 22.9 | 34.3 |
| 1024×768 | Walk | 17.1 | 22.9 | 34.0 |

Initial digging maxima of 66.7 and 57.1 ms prompted tracing, sharing clod geometry and caching the vertical interpolation pass. Isolated longer frames remain. I saw no repeated impact or slump hitch in the final samples.

### Failures and limits

- The new stance test initially compared two points inside the flat part of the cut. Moved the probes to the ramp and far face. In seed 13 the bot stored a find against a rock and it rolled back onto the road. It now uses the opposite verge there. The control script aimed straight at a rock over a small remaining patch and got stuck. Cutting in from the sides worked.
- First grain pass streaked where the texture clamped and smeared on steep faces. Switched to wrapping and three-axis sampling, then repeated the inspection. A supplemental exposure capture bypassed the view's loose-stone creation and failed at release. Repeated through the game's order handler at both sizes.
- `npm run build` and `node scripts/check-docs.mjs` passed. No console errors, warnings, external traffic or WebAssembly requests in the passing runs. Built files contain HTML, CSS and JS only. No image or sound files.
- I did not hand-play all 36 m, time a human, listen to the tones, test a hosted build or try another browser, machine or GPU. No publication. The director still needs to judge the feel of the wedge, the large head and faster rhythm.
