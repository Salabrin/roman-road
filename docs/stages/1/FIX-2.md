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

To be filled in by the builder.
