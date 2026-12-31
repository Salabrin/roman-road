# Stage 1, fix round 3: conventional controls and honest objects

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first and keep `main`'s `docs/STATUS.md`.

## Why

The director played **Stage 1 · 04** and wrote [play notes 2](PLAY-2.md) on 2026-12-31. The decisions that followed are [D21 to D24](../../DECISIONS.md). The two-click spade was not understood and goes against what players expect; hands and tools came away from the view; reach was far too long; stones snapped to fixed pile spots; and the ground flashed green under the rammer.

The stage's fun question is unchanged: are ten tiles by hand satisfying, and do the four jobs feel different?

## Changes

1. **Spade: hold to dig (D21).** Remove the two-click drive and heave, its window, its marker and its words.
   - While the left button is held with the spade, it digs on its own steady rhythm at the point aimed at: in, lever, throw, again. Each stroke takes a spadeful and throws its dirt to the bank as now.
   - Moving the aim while holding moves where the next stroke lands. The player carves the trench by sweeping.
   - Releasing stops after the current stroke. There is no timing and nothing to fail.
2. **Rammer: one click per blow (D22).** A click raises and drops the rammer once on the aimed spot, with the ground reaction that exists now. A short recovery follows before the next click counts. Holding the button does nothing more than one blow. It should feel heavy and deliberate next to the spade.
3. **Hands and tools stay with the view.** In the director's words, "the hands and spade detach from the first person view, looks really odd". Whatever a tool does, the hands stay on it and both stay anchored to the player's view. The tool may reach toward the ground; it must never be seen leaving the hands or working on its own out in the world.
4. **Reach (D24).** Bring reach down from 6.5 to about arm's length plus the tool, near 2.5, in tuning. The player walks up to the work. When aiming at something too far, the hint says to move closer, as it does now. Check that every part of a tile can still be reached from somewhere the player can stand.
5. **Stones stay where they are put (D23).**
   - A carried stone is put down by clicking the ground: it rests at the point clicked. It can be put down anywhere on open ground that is not inside a trench and not on finished road. Remove the pile pad and its fixed spots.
   - Stones resting on the ground do not overlap each other; nudge a new one aside if needed. No physics.
   - A stone on the ground can be picked up again from where it lies.
   - Stones no longer belong to a tile. Any stone can be set in any empty slot of any tile that is ready for stone. This reverses the "stones stay with their tile" rule of fix round 1.
   - A tile is dug when its ground is deep enough and none of its stones is still in the trench, buried or uncovered.
   - The road as a whole always has exactly as many stones as slots, so it can always be finished.
6. **The green flash.** In the director's words, "when you use the rammer sometimes the ground flashes green even though you haven't actually finished with the section". Find the cause and remove it. Two suspects from reading the code: the whole tile is thrown away and redrawn after an order, which may show the grass beneath for a frame, and firm ground is coloured with green as its strongest channel. Say in the results what it was.

Keep the pace near 45 to 60 seconds per tile, measured with the automated player; walking up to the work will add time, so trim in tuning if needed and record it. The stamp for this round starts at **Stage 1 · 05**.

How it is built:

- The rules still decide every outcome. Orders carry the raw input: where a stroke or blow landed, which stone, and where on the ground it was put down. The rhythm of the held spade and the rammer's recovery are tuning numbers, and the rules refuse a stroke or blow that comes sooner than they allow.
- Stone positions on the ground are rules state and replay exactly.
- Update the hints in the words file for the new actions. Keep them short: the action should need little explaining.

## Out of scope

Everything the earlier notes list, and also:

- Throwing stones, stacking them, physics, weight or stamina.
- Any timing window, combo or streak on any tool.
- Changing the billhook or how a stone is set in a slot.
- A tutorial or first-time prompts beyond the one-line hint.

## Checks

The same rows as the note, with these additions:

- Tests: held digging takes strokes no faster than the rhythm; a second rammer blow inside the recovery is refused; a stone put down stays at that point and can be picked up there; a stone cannot be put down in a trench or on finished road; a stone from one tile can pave another; a tile is not dug while one of its stones lies in its trench; the whole road can still be finished from several seeds.
- Automated player: before and after, with each summary line that moved.
- Screenshots: every tool in use with the hands visibly on it; stones lying where they were put; the hint when out of reach. Capture a short frame sequence of ramming and confirm no frame shows green ground in the bed.
- Play one whole tile through the real controls, walking up to each piece of work.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

Built for planner review. Merged main `234c056` into the stage branch and verified STATUS matches main. Rules, tests and bot first (`72637df`), then the view and browser checks. The build played and captured was **Stage 1 · 05 · cc9a96a**. A rebuild after the results commit will pick up its short hash.

### Builder choices

- A held spade starts a stroke every 550 ms. Each stroke samples the aim at its start, digs at 245 ms and completes even after button release. A rammer click lands at 360 ms with 190 ms recovery. The rules enforce both intervals across tiles using timestamps on orders. The hands, sleeves, shaft and head now move together in camera space.
- Reach is 2.5 from the eye. Stones keep unique IDs. Lifting the last exposed stone clears the stone requirement immediately. A drop uses the clicked world point. If another stone would overlap, search outward in 0.08 steps up to 1.12. When no nearby space is free the stone stays in hand. Open grass counts as ground. If cleared later, a stone left there stays at that spot and must be lifted from the new trench.
- Removed the pad and tile ownership. Any held stone can fill any empty ready slot. Dirt still banks on the nearer side. No new jobs or tutorial.

### Green flash

The confirmed source of green in the bed was the firm material. In the previous build's saved rammer sequence one bed pixel at (827, 386) went from RGB (155, 88, 47) through (102, 80, 63) to (76, 89, 86) on the second blow, while the rest of the tile was unfinished. It stayed green-grey. Partial blows already updated the existing mesh in place. I could not reproduce a separate one-frame disappearance or prove what happened on the hosted page.

Changed packed soil to dark brown, warmed the slot base and replaced the green backing below the bed with earth. Checked two blows and an extended hold, 29 frames in all. No frame showed green ground. The browser check scans a 530 × 360 interior region, excluding the crosshair. A sample at (811, 305) went from (129, 73, 40) to (97, 58, 36), stayed there while held, then reached (79, 50, 37) on the next click.

### Checks and failures

- `npm test` passed 15/15. Covered cadence, recovery, reach geometry, replay, exact and nudged drops, forbidden drops, pickup, borrowed stones, buried and exposed blockers, and all 240 tiles across six seeds. Each road ended with all 240 distinct stones in slots. The first run passed 13/14 because an old test expected pickup before ramming to fail. The revised test requires pickup to work and early paving to fail.
- `npm run bot` started fresh and used orders alone. In order, the lines below are the merged baseline, fully separate walking and aiming for every stroke, two estimates overlapping travel with all or half the aim time, the chosen walking model before tuning, and final tuning.

  ```text
  431 orders sent, 58.94 simulated seconds per tile, 10 tiles finished
  431 orders sent, 66.67 simulated seconds per tile, 10 tiles finished
  431 orders sent, 55.72 simulated seconds per tile, 10 tiles finished
  431 orders sent, 56.11 simulated seconds per tile, 10 tiles finished
  431 orders sent, 61.28 simulated seconds per tile, 10 tiles finished
  431 orders sent, 59.7 simulated seconds per tile, 10 tiles finished
  ```

  Replaced the flat travel allowance with walking to within reach using speed and depth. Kept the old aim, turn and switch costs. Only held sweeps overlap movement with the stroke. Trimmed stroke duration from 720 to 550 ms, strike from 380 to 360 ms and recovery from 240 to 190 ms.
- `npm run build` passed after restoring four tool dimensions removed with the old animation tuning (TS2339). Served the static folder at a nested path. `node scripts/check-view.mjs` passed in Chrome. Used Playwright keyboard, mouse, wheel, pointer lock and Escape with a controlled browser clock for repeatable walking and captures. Finished three tiles, swapping one stone each way between the last two. Checked the four corners and both sides of the reach limit. The geometry test checks that a stance 0.4 toward the tile centre works even at full bed depth.
- Early Chrome runs caught a stale aim immediately after cutting and an unreliable fixed walk during frame startup. Recomputed replacement mesh transforms before picking and walked until the reticle became active. The first colour scan caught six teal pixels on the reticle outline. Excluded its box and used one canvas read per frame to remove a readback warning. Final run had zero console warnings, errors, page exceptions or outside requests.
- Separately played a full tile in real time through Playwright in a local opaque frame using right drag, WASD, number keys and clicks chosen from live screenshots. Walked up to the plants, swept the bed twice, set three stones on each side, held the rammer for 1.5 seconds for just one blow and clicked for the next. Retrieved and laid all six. Inspection pauses make this unsuitable for human timing.
- Inspected 11 views at both 1280×720 and 1920×1080, including all tools working, partial jobs, free drops, the distance hint and three paved tiles. Hands stayed on the tools. Local logs and captures are in `artifacts/fix3/`, with paired views and blow frames in `screens/` and the separate playthrough in `live/`.
- `node scripts/check-docs.mjs` passed with these results in place.

### Limits

No blocking fault observed. Stone stand-ins still grow to fit a slot. Pace is near the upper target. Did not check other browsers, the hosted page, the 40th-tile line in Chrome or sustained human ten-tile pace and satisfaction. Planner review and director play remain pending.
