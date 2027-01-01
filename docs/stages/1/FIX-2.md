# Stage 1, fix round 2: actions that match the work

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first and keep `main`'s `docs/STATUS.md`.

## Why

The director played **Stage 1 · 03** and wrote [play notes](PLAY-1.md) on 2026-12-31. His words and the decisions that followed are [D17 to D20](../../DECISIONS.md). In short: the spade's hold and release does not match the real motion, lifted stones should be carried and not teleported, and the rammer must be seen to hit the ground.

The stage's fun question is unchanged: are ten tiles by hand satisfying, and do the four jobs feel different?

## Changes

1. **Spade: drive, then heave (D17).** Remove hold and release and its meter.
   - A click stamps the spade into the ground at the point aimed at. The spade is seen to sink over a short time and then sits seated for a short window.
   - A second click levers the spadeful out. In the seated window it lifts a full spadeful. Earlier, while the spade is still sinking, it lifts a small one. Left too long, the spade comes back up with nothing and the player starts again.
   - The player must be able to read the right moment from the spade itself. A small cue is allowed if the motion alone is not enough; say which you used.
   - Clicking twice as fast as possible must be clearly worse than waiting for the seat.
   - The dig happens where the spade went in, not where the player looks at the second click.
2. **Dirt lands in a bank (D18).** Each heave throws the dirt to the nearer side of the road, where it is seen to land and build a low bank along the roadside. The bank grows with the amount dug. It is only drawn: no order touches it, nothing has to be done with it, and it never blocks walking, aiming or the piles.
3. **Stones are carried out (D19).** With the hands, a click on an uncovered stone picks it up, and the player sees it in their hands. A click on the tile's pile place by the roadside puts it down there. One stone at a time. The pile place is visible before the first stone arrives. A stone is no longer moved by a single click. Laying is unchanged: pick up from the pile, carry, set in a slot.
4. **The rammer strikes the ground (D20).** While the button is held, the rammer is seen to rise and drop onto the aimed spot on each beat. Each blow is what firms the ground: the rules take one blow at a point, not held time. At each blow the ground reacts where it is hit: it sinks and darkens around the spot, with a short puff of dust. The player should be able to tell which ground has been struck from the ground alone.
5. **Small fix.** Give the seeded scatter of plants and stones an attempt limit so a tight tuning cannot hang the start (fix round 1 review, finding 3).

Keep the pace near 45 to 60 seconds per tile. Carrying stones out adds time, so measure with the automated player and trim elsewhere in tuning if needed; record what you changed. The stamp for this round starts at **Stage 1 · 04**.

How it is built:

- The rules still decide every outcome. Orders carry the raw input: where the spade went in and when the second click came relative to the drive; where a blow landed; which stone and which pile. The view owns the animation, the dust and the bank.
- The amount of dirt in the bank is derived from the rules' ground, so it replays exactly.
- Every time, window, size and count is in the tuning file. Every word the player reads is in the words file; update the hints for the new actions.

## Out of scope

Everything the [note](NOTE.md) and [fix round 1](FIX-1.md) list, and also:

- Any job that handles the dirt: shovelling the bank, flattening it, carting it away, or using it as fill.
- Carrying a stone to another tile, throwing stones, dropping a stone anywhere but the pile, stone weight or stamina.
- Changing the billhook or the laying of stones.
- Sound. It is still optional and may be skipped.

## Checks

The same rows as the note, with these additions:

- Tests: a heave in the seated window lifts a full spadeful, an early one a small one, a late one nothing; two clicks with no wait never beat a seated heave over a whole tile; a stone can be put down only at its own tile's pile and only while held; one blow firms ground only around its point; the scatter ends within its attempt limit on a deliberately tight tuning.
- Automated player: before and after, with each summary line that moved.
- Screenshots: the spade seated in the ground, dirt in the air or the bank after several heaves, a stone in the hands on the way to the pile, the rammer at the moment of impact with the ground changed beneath it.
- Play one whole tile through the real controls.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

Built for planner review on `stage/1-one-tile`. Merged main at `6ac86ce` and verified STATUS matches main. Rules, tests and bot came first (`f06cd0c`). Played and captured **Stage 1 · 04 · 6f8ef8d**. A rebuild after this results-only change will show the new short commit.

### Builder choices

- The first click fixes the tile and point. The blade sinks for 400 ms and stays seated for 850 ms. Its stop, a gold reticle and “Click now to heave” mark the window. The second click sends the original point and elapsed time to the rules. Early takes 18%, seated takes a full bite and timeout lifts empty. The lever and return take 300 ms. No meter.
- Each scoop sums the actual change in ground height over the affected area, split by the drive's nearer verge (right on a tie). Compaction adds nothing. The view throws clods and raises that side's low bank on landing. Its height scales with the square root of cumulative volume. Neither bank nor particles take clicks.
- The outlined pad on the right marks the local pile. Clicking the pad or a stone already on it while carrying puts the lifted stone there. The last stone must be down before ramming. The billhook and laying rules are unchanged.
- One blow per 375 ms beat, two at the centre to firm it. The first bot run exceeded the pace target. Widened the rammer core from 1.07 to 1.40 and radius from 1.48 to 1.76 so four overlapping areas cover the bed. No fixed targets. The bot waits 500 ms to heave and budgets a turn for each pickup and each deposit. Kept the old aim, turn, switch and travel costs.
- Scatter allows 128 attempts per group. Impossible spacing raises an explicit error instead of hanging or silently omitting a stone.

### Checks and failures

- `npm test` passed 14/14. Covered the window boundaries, local excavation and volume, single blows, exact replay, job order, carrying one at a time, wrong pile, empty hands, slot ownership and 240/240 tiles across six seeds. Impossible spacing stopped at 128 attempts. On the opening tile, instant heaves took 30 attempts versus six seated, or 9.0 versus 4.2 seconds including return and excluding aiming.
- The first test run passed 8/12. With the wider rammer the old six-point route reached the threshold on blow 11 and the rules rejected blow 12. Updated the successful route to four areas and added a separate regression test requiring rejection of that extra blow.
- `npm run bot` played ten fresh tiles through orders only. These are the merged baseline, first pass with carrying and final wider rammer in order.

  ```text
  351 orders sent, 59.84 simulated seconds per tile, 10 tiles finished
  471 orders sent, 62.24 simulated seconds per tile, 10 tiles finished
  431 orders sent, 58.94 simulated seconds per tile, 10 tiles finished
  ```

- `npm run build` passed. Served the built files from a plain static subfolder. The sandbox initially denied localhost. Reran with local access. The first Chrome run failed a pile removal assertion because the low check ray hit a nearer row. The check now clears near rows first and verifies the same ray before and after pickup. `node scripts/check-view.mjs` passed in Chrome through Playwright, including three consecutive paved tiles, pointer lock, wheel, keys, Escape, timeout and looking away before heaving. Zero console warnings, errors, exceptions or external requests.
- Played the opening minute and finished a separate whole tile using Chrome keyboard and mouse input through Playwright, choosing actions from live screenshots inside a local opaque frame with right-drag look. A 30 ms heave barely dented the soil. Turned away and heaved at the original drive, carried one stone midway and five later. A 155 ms ram hold left the bed unchanged. One blow darkened a patch. Paved all six slots and walked across the bank. Inspection pauses preclude a pace measurement.
- Inspected 13 views at each of 1280×720 and 1920×1080, including the start, each job partly done, seated blade, dirt in flight, bank, carried stone, impact and three finished tiles. Adjusted the bank to join the separate mounds and delayed the dirt launch until the blade starts lifting. A further frame sequence showed two rises and drops, dust on each impact and the same patch going from loose to partly packed to firm. Local evidence is under `artifacts/fix2/` in `screens/`, `motion/`, `live/` and the check logs.
- `node scripts/check-docs.mjs` passed with these results in place.

### Limits

No blocking fault observed. The hands and active tools use simple stand-ins and the upper grip can leave the frame at the top of a close strike. Stones still grow to fit paving slots. No sound added. Did not check other browsers, the private hosted page, the 40th-tile message in Chrome or human ten-tile pace and satisfaction. Planner review and the director's play verdict remain pending.
