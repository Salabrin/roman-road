# Stage 1, fix round 4: stones as real objects

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first and keep `main`'s `docs/STATUS.md`.

## Why

The director played **Stage 1 · 05** and wrote [play notes 3](PLAY-3.md) on 2026-12-31. The decisions are [D25 to D28](../../DECISIONS.md).

The stage's fun question is unchanged: are ten tiles by hand satisfying, and do the four jobs feel different?

## Changes

1. **Stones are physical and stackable (D27).** In the director's words: "Stones need to be physical and stackable, I don't like this node system".
   - A loose stone is a solid object. Put down or let go, it falls, lands, can tip and settle, and comes to rest on the ground or on other stones. Stones can be piled on each other.
   - Remove the rule that nudges a dropped stone to a free spot, and any fixed or hidden positions for loose stones.
   - Picking up: click a loose stone to take it into the hands, wherever it lies, including from the middle of a pile. The stones above it then settle.
   - Putting down: a click lets the stone go a short way in front of the hands, at the point aimed at within reach. It can be put down anywhere, including on other stones and into a trench.
   - The player cannot be trapped or pushed by stones. Stones do not need to collide with the player.
   - A tile is dug when its ground is deep enough and no stone is resting inside its trench. A stone that falls back into a trench must be lifted out again.
   - Laying keeps its six places for this round: with a stone in the hands, a click on an empty place in a rammed trench sets the stone there, fixed and no longer loose.
2. **Where the physics lives (A12).** The rules own it, so that where stones rest replays exactly and later workers can find them.
   - Use a pure JavaScript physics library with no browser or engine calls and no WebAssembly; the play page may block WebAssembly. Step it at a fixed interval from the rules' passing of time, never from the frame rate.
   - The view draws stones where the rules say they are.
   - Stones that have come to rest should go to sleep so 240 of them do not cost anything.
   - If exact replay cannot be had, stop and say so in the results before building around it.
3. **Rammer: hold to ram (D26).** While the button is held, the rammer strikes on its own steady rhythm at the point aimed at, as the spade digs. Each blow still does what one blow does now. Remove the one-click-per-blow rule and its recovery. A single click still gives one blow.
4. **Reach (D25).** Raise reach from 2.5 to about 3.5 in tuning. It should feel like a person with a long-handled tool: no need to stand on the spot, no working across the whole tile from one place.
5. **One heap of dirt per tile (D28, A11).** Replace the banks along both sides. Each tile's dirt is thrown to one heap beside that tile, on one fixed side, and the heap grows as the tile is dug. Still only drawn: no order touches it, nothing collides with it, and stones and the player ignore it. Place it so it does not cover the trench or the ground where the player will most naturally put stones; say where you put it.

Keep the pace near 45 to 60 seconds per tile, measured with the automated player; record any tuning you change. The stamp for this round starts at **Stage 1 · 06**.

## Out of scope

Everything the earlier notes list, and also:

- Throwing stones, stone weight, stamina, stones that break.
- Free placing of paving stones in the trench. Laying keeps its six places.
- Physics for anything but loose stones: no physical dirt, plants, tools or player body.
- Any job that handles the dirt heap.

## Checks

The same rows as the note, with these additions:

- Tests: a stone let go above the ground comes to rest on it; a stone let go above another rests on top of it; taking a stone from under another lets the upper one settle; the same seed and orders give the same resting positions, run twice; a stone resting in a trench keeps that tile from counting as dug; held ramming strikes no faster than its rhythm; the whole road can still be finished from several seeds.
- Speed: with all the stones of ten finished tiles lying loose, the game still runs smoothly. Say what you measured.
- Automated player: before and after, with each summary line that moved.
- Screenshots: a pile of several stones stacked on each other; a stone in the hands; one tile's dirt heap part-grown and full; held ramming.
- Play one whole tile through the real controls, building a small pile and paving from it.
- Confirm the built files make no WebAssembly request.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
