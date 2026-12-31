# Stage 1, fix round 10: no tiles

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

Do [fix round 9](FIX-9.md) in the same piece of work and write its results in its own file. One build, one stamp, starting at **Stage 1 · 11**.

## Why

The director's words are in [play notes 7](PLAY-7.md). The decisions are [D42 to D44](../../DECISIONS.md), and [DESIGN](../../DESIGN.md) "The work" describes the result. This round rebuilds the core of rounds 6 to 8; keep what still serves and remove the rest cleanly.

## Changes

1. **No tiles (D42).** "Let's get rid of this concept of tiles. Just clear space, tamper it, and if it's big enough for a floor tile then allow the player to place it."
   - The road is one strip of ground of the same length and width as now. Remove tiles from the rules: no per-tile jobs, readings, thresholds, clean-up, stone yields or heaps. Digging stays; the planner read "clear space, tamper it" as shorthand and the director did not object.
   - **Paving stones.** A laid stone becomes a flat paving stone of one standard size, the size of one of the old places, square to the road. It may be laid anywhere on the strip where the ground under its whole footprint is clear of plants and loose stones, dug to the floor and firm, and where it overlaps no other paving stone. Allow a small tolerance so one stray sample does not refuse it; put the tolerance in tuning and say what it is.
   - **Fit without slivers.** A stone goes where it is aimed, but within a small distance of a laid stone or of the strip's edge it slides flush against it. The road must be able to be paved completely with no gap that cannot be filled. Say how you did it.
   - **Finished.** The road is finished when it is paved from end to end: a set high share of the strip, with no unpaved gap longer along the road than a set small amount. Both in tuning. The end-of-road line shows then.
   - **One reading.** Replace the job list with a single small reading of the length paved against the road's length. Remove the per-tile flash, tick, sound and first-tile line. Each laid stone lands with its own thud and puff.
   - **Supply.** A random one to four buried stones for every stretch of ground the size of an old tile, spread irregularly, not on a grid. Outcrops as now. The two "always enough" rules, restated by length: over the whole road 10 to 15 percent more stones than paving needs; and for any point along the road, the stone available from the start up to four old-tile lengths beyond it is enough to pave up to it.
   - **Dirt heaps** are spaced along one shoulder; each stroke's dirt goes to the nearest.
2. **The ground shows what it needs (D44).** Colour is depth and surface is firmness, and the two must never be confused.
   - **Depth.** Topsoil is dark brown. At the right depth lies a pale, hard floor. The spade cannot cut it: it rings, stops and digs no deeper there. Brown still showing means not deep enough. Remove any other shading that could be mistaken for this.
   - **Firmness.** Loose ground is rough, with clods and small shadows. Each blow visibly flattens the patch it hits. Firm ground is flat and smooth and a little darker. On loose ground the rammer gives a dull thud and dust; on firm ground a sharp knock, a bounce and no dust.
   - **Footprints**, if cheap: the player leaves them in loose soil and not on firm ground. View only. Skip if it costs more than an hour and say so.
   - **The carried stone's outline.** While a stone is carried, its footprint is drawn on the ground aimed at, after any sliding flush. Solid when it would be accepted. When not, the failing patches show inside the outline as what they are: brown where too shallow, lumpy where loose, the plant or stone that is in the way. A click on a spot that does not fit keeps the stone in hand, as now. Off the strip, the stone is set down or tossed as now.
   - **One teaching line** on the start screen, in `src/words.ts`: brown means dig, pale and lumpy means ram, pale and flat means pave. No other new text.
3. **Buried stones behave physically (D43).** "I don't like this idea that you dig cleanly around stones, I want it to behave a bit more physically".
   - A buried stone is a real object in the soil at its own depth and tilt, hidden until digging reaches it.
   - The spade rings off it and removes no soil within its footprint, so the soil under it stays until it is lifted.
   - Digging around it exposes it bit by bit. Once enough of it is free, in tuning, it comes loose as an ordinary physical stone and may tip or settle into the hollow.
   - It can be picked up only once loose. A click on a stone still held by the soil makes it rock a little and does nothing else.
   - After it is lifted, the soil it sat on is ordinary soil to dig.
4. **Plants hold more ground (D43).** Enlarge the patch each plant protects from the spade, and make the plant's spread on screen match that patch so the player can see it. Size in tuning; say what you chose.

No pace band. The automated player works along the strip in stretches; report its time per old-tile length so it can be compared with 68.65 s, and say how it chooses where to lay.

## Out of scope

Everything the earlier notes list, and also:

- Stones of different sizes or shapes, turning a stone before laying, processing (D36).
- Contracts, settlements, laying out the line, pay (D39, stage 2). The strip stays a fixed straight strip.
- Digging or ramming outside the strip.
- Any bar, number or text for depth or firmness.

## Checks

The same rows as the note and round 9's, with these additions:

- Tests: a stone is accepted on ready ground and refused when any one condition fails (plant, loose stone, shallow, loose, overlap, off the strip); sliding flush leaves no gap between neighbours; the road can be paved to "finished" from six seeds, in order and in a scattered order; the spade cannot go below the floor; a blow flattens and firms only what it reaches; a buried stone blocks the soil under it, comes loose when exposed and cannot be lifted before; the two supply rules on six seeds; exact replay still holds; no rule or test mentions a tile.
- Screenshots, at 16:9 and 4:3: the three looks side by side (brown, pale lumpy, pale flat); a half-dug patch; a half-rammed patch; the outline solid; the outline failing for each reason; a buried stone a quarter, half and fully exposed, and after it settles; a plant with its protected patch dug around; a stretch of free paving including a flush row; the finished road and its line.
- Play through the real controls: pave a stretch about three old tiles long in scattered order, lifting at least two buried stones and carrying from an outcrop.
- Speed with every outcrop mined and a long stretch paved. Say what you measured.
- Confirm the built files still make no WebAssembly request and add no sound files.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

2026-12-31, **Stage 1 · 11**, with [round 9](FIX-9.md). Strip rules `d5987e0`, combined code and checks `9afd6ed`. The stamp appends the current short commit at build time. Built for review, awaiting director play.

### Decisions

- The director resolved the packing question in chat. Allow free aim and short flush snaps. Empty hands lift a laid stone so a stranded gap can be corrected. A 1.6 × 1.8 m rectangle slides up to 0.18 m per axis toward nearby matching faces or strip edges. No rotation or hidden places. Starting at a corner and extending flush fills the 4.8 × 144 m strip exactly. Independent starts can still leave a gap too small for a stone.
- Check the projected boxes of loose stones, root circles, strip bounds and laid rectangles. Allow **one** stray shallow or loose ground sample in total, with no tolerance for objects. Paved metres are covered area divided by road width. Finish needs at least 99% and no longitudinal gap over 0.12 m anywhere, including ends. Sweep the intervals between every pair of successive lateral edges.
- The 7.5 cm grid holds depth and firmness separately. A full cut takes 12 cm down to a hard 42 cm floor. Raised clods flatten as firmness grows. A spade rings on the floor and a rammer bounces without dust on firm ground. A brush can still reach unfinished soil beside the contact. Loose footprints are view-only, up to 16, removed when the surface changes.
- Root radius is 0.62 m times plant size, up from 0.465. Seeded rock cover at the centre is 2.6–4.2 cm and tilt up to 0.047 radians either way. A cut through cover skips the solid box, counting only soil for the nearest heap, and stops at its underside. Once the cover is gone and surrounding samples average at least 74% exposed, the same rock enters fixed-step physics in place. The spade cannot dig beneath it while covered. Heaps are 4.8 m apart. Supply draws 1–4 per 3.6 m at generation only. Five outcrops cover local shortfalls plus surplus.
- A dashed coral outline leaves the failing material or obstruction visible. A solid green one means the stone fits. The preview and click share the same fit calculation. Each landing gives a puff and synthesized thud.

### Checks

- `npm test` passed 42/42. Included all six refusals and retention, one vs two stray samples, snaps, lifting to repair a short gap, local digging and compaction, protected soil, progressive release, heap and stack behaviour, charge, mining, exact replay and sleep. Six seeds each finished all 240 placements both in sequence and scattered through orders. Removing one broke completion and replacing it restored it. Tested total reserve and the prefix immediately before each new source comes within 14.4 m. No remaining tile references in rules, tests, view or scripts.
- `npm run bot` played 36 m from seed 42. It clears ahead, works from unfinished samples, sets finds on the verge, aims for green, mines the deficit and lays three abreast from a corner in four 9 m stretches. These are the bot's chosen centres. The time includes simulated aiming, changes, action time and travel. The result rose from 68.65 s by 57.04 s per 3.6 m. Digging now takes repeated passes, there is no last-trace cleanup, and walking with stone rose from 70.47 to 139.22 s. No pace target.

  ```
  680 orders sent, 125.69 simulated seconds per 3.6 m, 36 m paved, 139.22 seconds walking with stone
  ```

- Chrome at 1280×720 and 1024×768. The opt-in `scripts/check-view.mjs` observes state to aim real pointer-lock mouse and keyboard input. Paved 10.8 m in scattered order using five excavated stones and thirteen mined ones. Checked refused placement, early lift, lifting a laid stone and replacing it. Replayed 2,315 recorded input, clock and capture steps with `--static` against the ordinary build served from a nested static folder at both sizes and 1920×1080. All read 10.8 / 144 m and generated 19 landing sounds including the replacement. Also played 61 s in real time with right-drag controls at 4:3, clearing, digging, ramming, lifting, trying an unsuitable spot and digging beneath the stone.
- Inspected the starts, partial jobs and finished stretch at all three sizes. At both requested ratios inspected the protected plant, partial dig and blow, the first rock at about 22%, 55%, release and rest, three ground looks together, solid fit and each dashed refusal, freely offset placements beside a flush row and the 144 / 144 m finish with its line. Brown, pale rough and pale flat patches were distinct. More of the rock's side appeared at each cut. The last two poses were similar after it settled. The carried stone can obscure the nearest part of the outline at close range. Local captures in `artifacts/fix10/static/`, `screens/` and `live/`. The extra layouts, finish and speed scenes use opt-in order-driven setup.
- `--speed` walked 300 distinct animation frames with all five outcrops mined, 72 m paved and 105 loose stones. Median / p95 / maximum frame intervals in ms were 17.2 / 23.0 / 34.3 at 1280×720 and 17.2 / 22.9 / 33.7 at 1024×768. Headless Chrome on this machine, other checks overlapped the larger run.
- `npm run build` and `node scripts/check-docs.mjs` passed. No console warnings, errors, external or WebAssembly requests in the passing browser runs. No WebAssembly or sound files in the build.

### Failures and limits

- Corrected two test setups that assumed a full heap and scheduled both rammer blows at one timestamp. Fixed a leftover slot reference in clod sizing. The initial scene loader reused a page across hash changes. It now starts each setup afresh. A flush preview climbed the shoulder because its outer stroke sampled beyond the road. Sampled inside the outline and rechecked both shapes.
- In an early scattered controls run two independent starts left a gap about 0.16 mm too short. Kept strict non-overlap and the director's lift remedy. Added a regression for that case and used connected scattered placements for the completed run.
- Did not hand-play all 144 m, judge the sound by ear, test another browser, GPU or hosted build, or measure human pace. No contracts, line layout or processing. Planner review and director acceptance remain open.
