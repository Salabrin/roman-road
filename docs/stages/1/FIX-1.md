# Stage 1, fix round 1: the right order and less regular work

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first and keep `main`'s `docs/STATUS.md`.

## Why

The director played or looked at **Stage 1 · 02** and said, on 2026-12-31:

- "Doesn't make sense to me to flatten the ground before digging", then, to the order clear, dig, ram, lay stone: "That's fine, just needs to make logical sense and match the known history" ([D14](../../DECISIONS.md)).
- "make the work a bit less regular (i.e. random placement of plants to remove, ground deformation that isn't node based, etc.)" (D15).
- He chose "Dig up stones, lay them as found" for where stone comes from (D16).

The stage's fun question is unchanged: are ten tiles by hand satisfying, and do the four jobs feel different?

## Changes

1. **New order: clear, dig, ram, lay stone.** Tools on keys 1 to 4 follow the same order: billhook, spade, rammer, hands. "Level" is renamed "Ram" everywhere the player reads it.
2. **Plants are irregular.** Each tile gets its plants from the seed: a varying number, at scattered positions, in a few sizes. A large plant takes more than one cut. Keep the average work per tile close to today's.
3. **Digging shapes the ground where you dig.** Replace the scoop counter with a grid of ground heights for each tile, fine enough that the player cannot see cells. A scoop lowers the ground around the point aimed at, with a soft edge. The tile is dug when nearly all of it has reached trench depth; the threshold is a tuning number. The player should see the hole they made, not a uniform step.
4. **The timed scoop stays, without the tap exploit.** A release in the zone takes a full bite, a release outside it takes a small bite, and a release below a minimum fill takes nothing (review finding 1).
5. **Ramming compacts the dug bed where you ram.** Replace the four bumps. After digging, the bed is loose and uneven, as the scoops left it. Holding the rammer on a spot flattens and firms the ground around it, and the look of the ground shows which parts are done. The tile is rammed when nearly all of the bed is firm. This is where the rammer hiding a bump (finding 2) should disappear; say if it does not.
6. **Stone comes out of the ground.** Digging uncovers stones at seeded spots in the trench. A stone that is uncovered must be lifted out with the hands (key 4) and is set on the pile beside the tile. Those stones are what the player lays. Every tile always yields enough stones to pave itself, so stone is never short. There is no cutting or shaping job. Stones stay with their tile: a stone lifted from a tile goes to that tile's pile and can be laid in any of that tile's slots, and nowhere else. This replaces the part of A9 that let a stone go in any ready trench.
7. **Small fixes.** Give the page a title (finding 3). Add the short commit to the build stamp at build time and keep the stage and number (finding 4). The stamp for this round starts at **Stage 1 · 03**.

How it is built:

- The ground grid, the plants and the buried stones are rules state, made from the seed, and replay exactly. Orders carry where the player aimed within the tile and the raw input; the rules decide what changed.
- Every threshold, brush size, count range and time is in the tuning file.
- Aim for the same pace as before: 45 to 60 seconds per tile by hand.

## Out of scope

Everything the [note](NOTE.md) lists, and also:

- Cutting, shaping or carrying stone any distance. Quarries. Running out of stone.
- Marking the line, surveying, drainage.
- Spoil heaps, wheelbarrows, or anywhere the dug earth has to go.
- Free placement of paving stones. Laying keeps its slots in this round.
- Any history text.

## Checks

The same rows as the note, with these additions:

- Tests: a job cannot be done out of the new order; a release below the minimum fill removes nothing; a tile cannot finish digging with a buried stone still in it; every seed tried yields enough stones for its tile; the same seed and orders give the same ground.
- Automated player: run it before and after, and record each summary line that moved.
- Screenshots: a half-dug tile and a half-rammed tile where the uneven ground can be seen, and two tiles side by side showing different plants.
- Play one whole tile through the real controls.

## Recording

Write results in a "Results" section at the end of this file. Put your own decisions there too; the planner carries them into DECISIONS and STATUS. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

Built for planner review on `stage/1-one-tile`. Merged `origin/main` at `287ced0` into the stage branch and kept main's STATUS. Rules, tests and bot came first (`507db23`), followed by the view, controls and a buried-corner regression test. The checked build shows **Stage 1 · 03 · 778fe8f**. A rebuild takes the short commit from the checkout, including after a results-only commit.

### Decision for the planner

The director resolved the conflict with the cross-tile part of A9. “Keep stones local to their tile. Lift to its pile, then place in any of its six slots.” Each stone keeps its identity from burial through paving. Key 4 lifts exposed stones straight to that pile, even partway through digging. After ramming, any of the six can fill any empty slot on that tile.

### Builder choices

- Keys 1–4 select billhook, spade, rammer and hands. Seed 42 gives 3–5 scattered plants per tile in three sizes. Large plants take two cuts. The final average across 40 tiles was 5.35 cuts.
- Each tile has 65 × 49 height and firmness samples with seeded relief. Both jobs use soft edges around the aim point. Digging needs 92% at depth 0.32 and every stone lifted. Stones show at depth 0.16. The scoop has a 0.98 core and 1.46 radius.
- The meter fills in 2.5 seconds. Below 42% does nothing, 70–90% inclusive takes a full bite, and other releases take 30%.
- Ramming needs 92% firm. At the centre it takes 750 ms to flatten loose brown soil to a smooth dark bed at depth 0.42. The core is 1.07 and the radius 1.48.

### Checks and failures

- `npm test` passed 10/10. Covered job order, repeated actions, release boundaries, local changes, accumulated holds, exact replay including the ground, lifting and slot ownership. Paved all 40 tiles in reverse order for each of six seeds (240/240). On seed 1, tile index 11, over 93% was deep enough with one stone still buried in a corner. Ramming stayed locked until it was uncovered and lifted.
- The first rules run passed 8/9. At a one-third large plant chance, 5.775 cuts per tile exceeded the test's upper bound of 5.5. Reducing the chance to one quarter passed the unchanged test and brought simulated pace back inside the target.
- `npm run bot` used orders alone from a fresh start. It kept the previous aim, turn, switch and walking estimates. The new route takes six in-zone scoops, lifts six stones one at a time, rams six spots and lays six stones. The lines below show the merged baseline, first tuning and final tuning in order.

  ```text
  270 orders sent, 53.3 simulated seconds per tile, 10 tiles finished
  356 orders sent, 60.29 simulated seconds per tile, 10 tiles finished
  351 orders sent, 59.84 simulated seconds per tile, 10 tiles finished
  ```

- `npm run build` passed. Fixed an initial TS2367 by widening the mutable cut count to a number and removed a native config import warning by specifying the TypeScript extension. Served the static build from a plain nested folder at `/stage/`. Checked the title “Roman Road · One tile at a time” and the commit stamp.
- `node scripts/check-view.mjs` drove Chrome through Playwright with pointer lock, mouse, keys, wheel and Escape. It finished three consecutive tiles from fresh, including placing stones in different slot order. The sandboxed frame fallback also passed right-drag aiming and cutting. Zero browser warnings, errors, exceptions or external requests.
- Separately played the opening minute and finished one tile in Chrome using keyboard and mouse through Playwright, choosing actions from live screenshots. Taps and a 460 ms hold left the soil unchanged. Cut a large plant twice, dug and lifted three stones, switched back to dig, lifted the rest, rammed and paved. Pauses for inspection make this unsuitable for timing.
- Inspected nine views each at 1280×720 and 1920×1080 in local `artifacts/fix1/screens/`. Start, adjacent tiles with different plants, partial clearing, half-dug ground, meter, partial lifting, half-rammed bed, partial paving and three finished tiles. Increased shading after the first loose bed looked too flat. The final scoops show individual hollows without visible cells. Firm and loose areas are distinct. The smaller, lower rammer covers a little of the lower right but no longer hides a required target or the aim point. Logs and separate play captures are under `artifacts/fix1/`.

- `node scripts/check-docs.mjs` passed with these results in place.

### Limits

No remaining blocker observed. Stone stand-ins visibly grow to fill their slots. The bot is near the high end of the pace target. Human ten-tile pace, satisfaction and whether the jobs feel distinct still need director play. Did not check other browsers, a whole tile inside the sandboxed frame, the final 40th-tile message in Chrome or a hosted build. No publication or pull request. Planner review comes next.
