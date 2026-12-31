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

2026-12-31 · Tested build **Stage 1 · 06 · 225259c** on `stage/1-one-tile`. Merged main `749de6a` in `e337ba1`. STATUS matches main. The director approved resolving the DECISIONS conflict by retaining A9–A12 verbatim for this merge only.

### Builder decisions

- Pinned `cannon-es` 0.20.0. The rules accumulate elapsed time and step 10 ms at a time, with 16 solver iterations, gravity 9.81, friction 0.65 and zero bounce. They skip the world step once all boxes sleep (speed below 0.1 for 0.4 s). Picking up a support wakes the connected pile. Changes to the bed wake nearby stones. The view reads positions and rotations.
- Release keeps the aimed X and Z, with a 0.46 gap above the hit or the highest overlapping stone. Static supports follow the shoulders, changing bed, exposed stones and paving. The player passes through stones. A loose centre inside the trench footprint below half a stone's height above grade blocks unfinished work there. Finished paving stays fixed.
- Reach went from 2.5 to 3.5. Holding the rammer samples aim for each new stroke, with impact at 360 ms and a 550 ms beat. A tap completes one stroke. The old recovery gate is gone. Digging and the work per blow are unchanged.
- The heap sits at each tile's midpoint on the left, X = −4.48, 2.08 beyond the trench edge. That leaves the near shoulder and the whole right side clear. The heap grows with the volume dug as the clods arrive. It has no picking or collision.

### Evidence

- Before integrating physics, 11 runs of a four-stone probe matched exactly over 900 ticks each, including removing the second stone. `npm test` passed 19/19 on Node 24.22.1. In the integrated replay, 2,000 ms at once and 50 pairs of 17 and 23 ms produced identical positions and rotations before and after removing supports. Checked falls, tipping, sleep, pickup, digging underneath, trench obstruction, held blow timing and six complete 40-tile runs in reverse order. All 240 loose stones slept and stayed unchanged over 10,000 advances. Releasing one again left the other 239 asleep.
- `npm run bot` used a fresh road and orders alone. The walking and aiming allowances stayed the same. The first line is the baseline and the second is the result.

  ```text
  431 orders sent, 59.7 simulated seconds per tile, 10 tiles finished
  431 orders sent, 55.53 simulated seconds per tile, 10 tiles finished
  ```

- `npm run build` passed. Served `dist` from a nested static folder. `node scripts/check-view.mjs` used Chrome keyboard, mouse, wheel, pointer lock and Escape with controlled time. Checked the corners and reach threshold, dropped a stone back into the trench, stacked two piles of three, took a middle stone, rammed by hold and taps, then paved three tiles including a swap across tiles. Zero console errors, warnings, page exceptions or outside requests. No WebAssembly request or response and no `.wasm` files. Babylon's unused Basis and KTX texture loaders still contain references to WebAssembly.
- Inspected 13 views at both 1280×720 and 1920×1080, including the start, four partial jobs, carry, both heap sizes, piles and finished stretch. Also inspected the falling stone, middle pickup and successive blows. The bed darkened twice during one hold. Under `artifacts/fix4/`, see `screens/` for the paired captures, `speed/sixty.png` for the stress run and `live/` for the separate playthrough.
- Separately played a complete tile on `051531f` before the wall adjustment, choosing right-drag, WASD, tool keys and clicks from live Chrome screenshots in an opaque frame with real time. Built a three-high pile on each side, pulled a middle stone, saw the top drop, restacked, held for four pairs of blows and laid all six from the piles. Inspection pauses make this unsuitable for timing a person.
- `node scripts/check-view.mjs --speed` worked 20 tiles through controls. Paved ten alternate tiles using their neighbours' stones so the ten finished tiles kept their own 60 stones loose in 20 piles. Verified 10/40 on screen. Resumed the browser clock and walked at 1280×720. Chrome recorded 300 distinct document timeline frames in 5.105 seconds of wall time (58.8 fps). Frame intervals were 17.1 ms median, 22.9 ms at the 95th percentile and 23 ms maximum. This measures a short walk past settled stacks. Only the control script and these results changed after the tested build.
- `node scripts/check-docs.mjs` passed with these results in place.

### Failures and limits

- Vite initially warned about a chunk over 500 kB. Split the physics library into its own chunk. A stress check found a drop directly against a wall or the outer limit could eject a stone several metres. Gave the boundary room for half a stone, softened wall contact and added a regression for three edge drops. A stone against a building can still tip away from it.
- The first cross-tile script targeted a stack layer that had already fallen. Changed the pickup order to take the last stone from one pile and the first from another. A longer run missed a pickup on tile 13 on both a long and a short carry route. Its calculated mouse Y was 733 in a 720-high window. Moved the scripted stance back from 0.72 to 0.92 and aimed at the top face. That fixed pickup but left tile 13 short of dug coverage in the long run. It passed alone. Tracing spade orders showed that strafing during a slightly angled sweep also moved the player along the road. The script had counted only sideways travel. It now tracks both axes using the pixel-rounded facing angle. Kept the active-target, lift and paving checks.
- No blocking fault seen in the final runs. Stand-in stones still grow to fit a paving slot. Since the dirt is visual only, a stone put directly into the heap can be obscured. Did not check the hosted page, other browsers or machines, cross-runtime replay, 240 stones rendering together, the final 40th-tile message in Chrome, or human ten-tile pace and satisfaction. Planner review and director play remain pending.
