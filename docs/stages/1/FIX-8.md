# Stage 1, fix round 8: work across tile edges

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 09** on 2026-12-31 and wrote: "Seems like you can't affect 2 sections at the same time (i.e. a dig only affects one section or another, same for tampering) let's fix that". This is [D41](../../DECISIONS.md).

## Change

1. **The ground is one surface.** A spade stroke or a rammer blow changes every bit of ground within its reach, whichever tile that ground belongs to. Aimed on or near the line between two tiles, it works both at once, with no seam, step or gap left along the line. The same holds for uncovering buried stones near a line, for the refusals (a plant or stone just across the line still blocks its own patch), for the 92% clean-up, and for the marks on the ground that show where the tool will land.
2. **Look for the same fault elsewhere.** Check the two ends of the road and the two long edges of the strip, and anything else that is decided "per tile" where it should be "per patch of ground". Fix what is the same fault; list anything else you find without fixing it.
3. **What stays per tile:** the six paving places, the readings on the job list, and the job-done flash and sound.

First reproduce it and say what caused it. The stamp for this round starts at **Stage 1 · 10**.

## Out of scope

Everything the earlier notes list. No tuning changes unless the fix forces one; say so if it does.

## Checks

The same rows as the note, with these additions:

- Tests: a dig aimed on a line lowers ground on both tiles by the same amount as the same dig in the middle of a tile; the same for a ram blow and firmness; a green blow too; a plant just across the line blocks only its own footprint; exact replay still holds; the whole road can still be finished from several seeds.
- Automated player: before and after. Its line may improve a little; say why if it moves.
- Screenshots: a dug hollow and a rammed patch that each straddle a line, from above and from standing height.
- Play across one line through the real controls with both tools.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

Built on `stage/1-one-tile` after merging main `cf18196`. Verified **Stage 1 · 10 · 08f0e21** before the results-only commit. The short hash in the stamp follows HEAD on rebuild.

### Reproduction and cause

- Before editing, I rebuilt 09 at `9406139`, cleared tiles 1 and 2 and worked just short of the first line in Chrome. Both tools left a sharp half-circle. In a separate seed 42 rules probe aimed exactly on the line, the two copies of the same point read −0.324 m and 0 after one dig. An ordinary blow on fresh ground gave firmness 0.5 and 0.
- Each order visited only the aimed tile. Its brush rejected centres outside that tile, its end samples belonged to that tile alone, and the view put vertical walls and independently shaded edges at every join.
- The corner run exposed a second fault. A ray aimed at the dug floor 12 cm inside the left edge hit the verge instead. Babylon's triangle tolerance scaled with the large landscape faces. Set the picking ray's numerical tolerance to 1e−7. No reach, timing, strength, threshold or other gameplay tuning changed.

### Builder decisions

- Use a single grid of soil, height and firmness. Adjacent tiles share the boundary samples. A stroke visits each sample once with one cooldown and one green-zone decision. Evaluate the seeded relief relative to the stroke along the road, so the same stroke cuts the same profile at a join and in the middle.
- Apply the existing protection and 92% cleanup to the affected beds. Refresh both owners of changed edge samples, including stone exposure and physical support. Each tile accounts for half the shared row's soil volume and keeps its heap, six places, readings and completion cues.
- Removed the internal walls. Both meshes use the same world positions, neighbouring slopes and grain at the join. The contact marks follow the ground triangles and stop at the outside of the strip.

### Checks

- Node 24.22.1, `npm test` passed 43/43. Compared the full footprint against a middle stroke for digging, ordinary ramming and green ramming from either owner of the line. The probe now reads −0.368 m on both sides after digging and firmness 0.5 on both after an ordinary blow. Also checked roots, an uncovered stone across the line, cleanup, exact replay including a loose stone on the join, both ends and both shoulders. Finished all 40 tiles by rules orders on six seeds.
- `npm run bot` played ten tiles from scratch before and after.

  ```text
  449 orders sent, 68.64 simulated seconds per tile, 10 tiles finished, 70.44 seconds walking with stone
  449 orders sent, 68.65 simulated seconds per tile, 10 tiles finished, 70.47 seconds walking with stone
  ```

  Compared individual travel legs. Mined stones 274 and 276 settled at slightly different pickup points beside the changed soil heaps. The larger shift was about 13 cm along the road. The order count and bot strategy stayed the same.
- `npm run build` passed without warnings. Served the built files from a nested static path in Chrome. `node scripts/check-view.mjs --across` used keyboard and mouse controls on the first join. Inspected the hollow and green blow from above and standing height at 1280×720 and 1920×1080. Image samples on both sides darkened. All four corners took a dig and a blow and aiming outside the road was inactive.
- The normal controls run finished two tiles in mixed order, including mining and cross-tile paving. Inspected the start, each partial job and finished stretch at both sizes. Separately played 63 seconds in real time via the sandboxed right-drag frame, working across the first join from both sides, clearing a protected plant and lifting a stone exposed beyond the line. Local captures are under `artifacts/fix8/before/`, `screens/` and `live/`.
- The additional `--speed` run with all 164 mined stones loose took 5.459 s for 300 frames at 1280×720. Median 17.2 ms, p95 22.9 ms. Final browser runs had no console warnings, errors, external or WebAssembly requests. `node scripts/check-docs.mjs` passed with these results.

### Failures and limits

- An old test expected an extra blow to do nothing even when it reached unfinished soil next door. Now it checks that only the neighbour changes and that a fully firm footprint still does nothing. The first corner run caught the ray fault above. Chrome also warned about repeated image readback in the new screenshot check. Requested a readback-friendly canvas and reran the check.
- No remaining seam seen. Did not visually inspect every join, play all 40 tiles by hand, check the hosted page, other browsers or devices, listen to speaker output or judge human ten-tile pace and satisfaction. Planner review and director play are pending.
