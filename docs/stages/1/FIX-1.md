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

To be filled in by the builder.
