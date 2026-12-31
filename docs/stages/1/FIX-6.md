# Stage 1, fix round 6: mining, and more to see

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 07** and wrote [play notes 5](PLAY-5.md) on 2026-12-31, which also record what other games do. The decisions are [D34 to D37](../../DECISIONS.md).

The stage's fun question is unchanged: are ten tiles by hand satisfying, and do the jobs feel different?

## Changes

1. **Rammer releases itself at the end (D34).** When the marker reaches the end of the bar, the rammer comes down by itself as an ordinary blow at the point aimed at. The button must be let go and pressed again to start the next blow. This replaces waiting at the end.
2. **Mining (D35).**
   - **Boulders.** The rules place boulders beside the road from the seed, at irregular spots on the shoulders, about one for every two or three tiles. Keep them clear of the trench, the dirt heaps and each other. A boulder is solid to stones. Make it solid to the player if that is cheap; say what you did.
   - **The pick.** A new tool on the next tool key. Hold the button while aiming at a boulder in reach and the pick strikes on its own rhythm, as the spade does. No timing and no weak points.
   - **What a boulder does.** Every few blows it cracks and sheds one loose stone, which falls and rolls as stones do now and can be picked up, thrown, piled and laid. The boulder visibly shrinks as it gives stones and is gone when it has given its last. Each blow is seen and heard: chips, dust, a sound made in code.
   - **Uneven stone.** A dug tile now gives between two and five stones, from the seed, instead of exactly six. Each boulder gives a number of stones from the seed.
   - **Always enough.** Two rules the placement must keep, with a test for each: over the whole road, tiles and boulders together hold 10 to 15 percent more stone than the 240 places need; and for every tile, the stone available from tile 1 up to a few tiles beyond it is enough to pave up to it, so the player never has to walk far back for stone. Numbers live in tuning.
   - **The job list.** Mining is not a job of a tile. The four jobs per tile stay as they are.
   - **Range cues** from round 5 apply to boulders and the pick.
3. **Less UI, more to see (D37).** The director: "I don't like the over reliance on UI for indications on success and failure... I'd want more visual cues".
   - **The ground tells the state.** Four looks that cannot be confused at a glance: grass; bare earth once cleared; a clean-edged trench of loose, lumpy, lighter soil once dug; dark, smooth, flat earth where rammed. Part-rammed ground shows firm patches and loose patches side by side, so the player can see where to strike next without any overlay.
   - **A green blow is seen and heard.** A wider ring of dust, the ground visibly sinks further, the view jolts a little, the sound is deeper. An ordinary blow gives a small puff.
   - **Reach by the tool's pose.** Out of reach, the tool is held low; in reach it comes up ready. Remove the words "Step closer". The crosshair states, highlights and ground marks stay.
   - **Job-done line on the first tile only.** After the first tile, a finished job is told by the ground, the flash, the sound and the tick. The job list stays.
   - **The rammer's bar stays**, small and near the crosshair.
4. **Flat dirt bug.** The director: "There's an issue with the dirt looking flat until you swing the rammer and only then can you see the actual state of the ground". Reproduce it first and say what caused it. The ground must show its true shape and firmness at all times, with any tool in hand, including straight after digging and after switching tools.

Pace: mining adds work, so the band widens to 50 to 70 seconds per tile, measured with the automated player, which must now mine what it needs. Record any tuning you change. The stamp for this round starts at **Stage 1 · 08**.

## Out of scope

Everything the earlier notes list, and also:

- Processing, cutting or dressing stones (D36: on the roadmap, not designed).
- Stones of different sizes, shapes, kinds or weights. Fitting stones to gaps.
- Timing, weak points or any skill game on the pick.
- Tool wear, stamina, carrying more than one stone, carts or baskets.
- Boulders in the road's path, or anything that blocks the road.
- Any text that states how Romans got or shaped their stone. Nothing on this is verified.

## Checks

The same rows as the note, with these additions:

- Tests: the rammer strikes by itself at the end of the bar and needs a new press; a boulder gives its seeded number of stones and is then gone; held mining strikes no faster than its rhythm; a mined stone is an ordinary loose stone; the two "always enough" rules hold on at least six seeds; the same seed gives the same boulders, yields and resting positions; the whole road can still be finished from several seeds.
- Automated player: before and after, with how it gets its stone and each summary line that moved.
- Screenshots: a whole boulder, a part-mined one with stones lying by it, and the spot after it is gone; the four ground looks side by side; a part-rammed bed; a green blow and an ordinary blow; the tool low and the tool ready; the ground straight after digging with each tool in hand.
- Play two whole tiles through the real controls, mining what the tiles lack.
- Speed with every boulder mined and the stones lying loose. Say what you measured.
- Confirm the built files still make no WebAssembly request and add no sound files.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

Built on `stage/1-one-tile` after merging main `e3e31fb`. Tested **Stage 1 · 08 · df81d23**. The results-only commit changes the stamp suffix on rebuild. Planner review and director play are pending.

### Flat dirt

The director clarified that it stayed flat after the flash, **after some ramming**. I investigated this on 07 before changing the view. Digging, lifting the stones and switching tools alone showed a washout during the 440 ms flash, then visible lumps. In Chrome's embedded right-drag view, four green hits at x ±0.9 and z 1 and 2.6 on tile 1 left the Ram job unfinished but the bed looked flat even after waiting and switching tools.

The centre really was firm. The old shading darkened the remaining rim twice, once for the depth gained by compacting it and again for firmness. The two surfaces looked nearly identical. I read the WebGL vertex buffers at draw time. The bed still had 300 distinct heights from −0.42 to −0.32 before and during the next swing. I found no delayed geometry update in this reproduction.

The view now removes compaction from the hollow shading, lights the actual slopes from the side, keeps unfinished soil visibly lighter and concentrates the completion flash on the lip. Repeating the four blows showed the light edges before raising the tool and after cycling all five tools. Compare `rim/switch3.png` with `rim-new/switch3.png` under local `artifacts/fix6/`. A fully packed patch stays flat.

### Builder decisions and tuning

- Each seeded group of two or three tiles gets one boulder near an interior seam, on either shoulder. Its yield covers the group's shortfall plus a share of the road's 10–15% surplus. Tiles yield 2–5. The four tile jobs and six paving places are unchanged.
- Key 5 selects the pick. Hold for one swing every 490 ms, contact at 270 ms, one stone every three hits. The boulder cracks and shrinks, then disappears. Stones fall from alternating sides with a seeded, varying push around 0.82 m/s. Raised the physics sleep speed from 0.10 to 0.14 to let crowded piles settle. The shrinking body supports loose stones. Players can walk through boulders. Walking currently clamps the camera to the map and has no obstacle solver.
- The rammer releases once at 1 s on the current aim. Another press is required. Kept the existing green power and timings. The wider dust ring, 0.034 m jolt over 165 ms and deeper tone distinguish a green hit. A normal puff clears the head. Tools rise over 145 ms. Removed “Step closer” and kept completion lines only on tile 1. The list, ticks, flashes, sounds, range marks and small bar remain.

### Checks

- Node 24.22.1, `npm test` passed 30/30. Covered a single automatic release and re-press, pick cadence, depletion, support, ordinary pickup and toss, exact replay of boulders, yields, positions and rotations, and sleeping with the surplus loose. Seeds 0, 1, 13, 42, 123456789 and 4294967295 supplied 267, 275, 269, 264, 271 and 274 stones respectively. All 240 prefix checks passed with at most two tiles of look-ahead. Finished all 40 in reverse order on each seed through rules orders.
- `npm run bot` before and after, from a fresh start on seed 42, gave the following lines in order.

  ```text
  411 orders sent, 57.57 simulated seconds per tile, 10 tiles finished
  439 orders sent, 55.17 simulated seconds per tile, 10 tiles finished
  ```

  Previously it carried 60 trench stones out and back. Now it sets aside 32, rams, mines the missing 28 locally with 84 pick orders and lays all 60. It budgets walking, aiming, switching and swings. Fewer trips out of the trench offset mining. No pace adjustment needed for the 50–70 s band.
- `npm run build` passed without warnings. Served the static output under a nested path in Chrome. `node scripts/check-view.mjs` used the keyboard, wheel, pointer lock and mouse with controlled time. Paved two whole tiles using eight dug and four mined stones, swapped stones between tiles, emptied the first boulder and half-mined the second. Checked early and automatic blows, no repeat after holding two more seconds or letting go, tile 1 lines and later ticks, Web Audio oscillator starts, right drag in a sandboxed frame and Escape. No browser warnings, errors, external requests or WebAssembly requests. Only HTML, CSS and JavaScript in the build. No sound files.
- Inspected 1280×720 and 1920×1080 captures of the start, four partial jobs, finished stretch, whole/part/gone boulders, chips, both reach poses, four adjacent ground states, ordinary and green blows and the dug and partly rammed bed with each tool. Two ordinary blows passed the bed pixel scan. Captures are in `artifacts/fix6/screens/`. Separately played 64 seconds of the opening in real time via Chrome screenshots and right drag on `137590b`, clearing, digging, lifting, tossing and mining. Then adjusted the ordinary puff and capture angles and reran the browser checks.
- `node scripts/check-view.mjs --speed` mined all 18 boulders by holding the pick, with 372 hit sounds and 124 stones left loose on the shoulders. Walking at 1280×720 in local Chrome, 300 distinct animation frames took 5.107 s wall time. Rendering timeline intervals were 17.2 ms median, 22.9 ms p95 and 23.4 ms maximum. The 140 buried stones were still in the ground.
- `node scripts/check-docs.mjs` passed with these results in place.

### Failures and limits

- The old corner fixture lost its buried stone under variable yields. Reproduced the same case on seed 98, tile index 9. Crowded drops initially stayed awake. Spread the releases, advanced time at pick cadence and adjusted sleep as above. The first bot run stalled on tile 5 when a set-down near a boulder blocked the trench. The bot now leaves clearance.
- The first controls run had the wrong tool after cycling. A scan counted nine teal crosshair pixels as grass. Restored hands and used a dark brown outline, keeping the zero-green requirement. A pile could interrupt held mining by getting between the player and the rock. The speed run approached from the outside. In play, change angle if a loose stone covers the aim point.
- No processing or player collision added. Did not verify the hosted page, other browsers or machines, speaker output, all 40 tiles through browser controls, or human pace and satisfaction. The local reproduction establishes the contrast problem. A separate device-specific rendering fault remains unconfirmed.
