# Stage 1, fix round 7: rich outcrops and free order of work

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 08** and wrote [play notes 6](PLAY-6.md) on 2026-12-31. The decisions are [D38 and D40](../../DECISIONS.md). D39 (a contract and laying out the line) is stage 2 and is not part of this round.

The stage's fun question is unchanged: are ten tiles by hand satisfying, and do the jobs feel different?

## Changes

1. **Few, rich outcrops (D38).** "For stone, way less nodes, way more stones per node".
   - Replace the 18 boulders with about five large outcrops along the 40 tiles, each holding about 30 stones, placed from the seed at irregular spacing on either shoulder. Numbers live in tuning.
   - An outcrop is clearly bigger than the old boulders and still cracks, shrinks in visible steps and vanishes when empty. Thirty stones is a long job; the shrinking must read all the way down.
   - **Solid to the player.** With a rock this size, walking through it will not do. Keep the player out of it with the simplest thing that works, and out of nothing else.
   - **A loose stone must not stop the pick.** In build 08 a stone lying between the player and the rock blocked mining. With thirty stones shed at one rock this would happen constantly. The pick reaches the rock through loose stones, and shed stones are pushed far enough to spread out, not heap at the face.
2. **Less stone from digging (D38).** "make sure the amount of stones from dig is random within range (1-4)". A dug tile gives 1, 2, 3 or 4 stones, each equally likely, drawn per tile from the seed. Add a test that over many tiles and seeds all four values occur and none dominates.
3. **Always enough, restated.** Over the whole road, tiles and outcrops together hold 10 to 15 percent more stone than the 240 places need. For every tile, the stone available from the road's start up to four tiles beyond it is enough to pave up to it. Stones are still carried one at a time; the longer walk is intended. No barrow, basket or carrying several.
4. **Free order of work (D40).** The director: "you can dig at any point or ram at any point but you can't dig plants or ram stones and you can't pave unless it's leveled so you have to switch around tools". Remove every rule that makes one job wait for another job to be complete on the tile. The ground decides instead:
   - **Spade.** Digs at any spot on the road strip, on any tile, at any time, except within a plant's footprint. Digging beside a plant is fine.
   - **Sickle or hands on plants.** As now, at any time.
   - **Rammer.** Firms any bare earth it strikes, dug or not, except where a loose or uncovered stone lies under the blow. Firmness on ground that is later dug away is lost with the soil.
   - **Laying.** A paving place takes a stone only when the ground under that place is dug to depth and rammed firm. Places become ready one by one, not six at once.
   - **Buried stones** are uncovered wherever the digging reaches them, as now.
   - **A refused action shows why in the world**, not in words: the spade glances off the plant and the plant shakes; the rammer knocks on the stone with a hard sound and the stone jumps a little; a stone offered to an unready place is not taken and the place shows as loose or shallow. No text.
   - **A tile is finished** when its six places are paved. The four ticks on the job list become a plain reading of the tile's state (no plants left; bed at depth; bed firm; six places paved) and may tick in any order. The job-done flash and sound still mark each first time a reading becomes true, and the line still shows on tile 1 only.
   - The thresholds that finish the last traces of digging and ramming stay, applied per tile as now.
5. **The automated player** keeps working tile by tile in the old order, which is still legal. Add tests that the other orders work: ramming before digging does no harm, digging a second tile before finishing the first, paving one ready place while the rest of the tile is undug.

No pace band this round: carrying will lengthen the tile time. Report the automated player's line before and after, and say how much of the time is walking with stone. The stamp for this round starts at **Stage 1 · 09**.

## Out of scope

Everything the earlier notes list, and also:

- Contracts, settlements, laying out the line, a map (D39, stage 2).
- Processing stone (D36).
- Barrows, baskets, carrying several stones, throwing further.
- Digging or ramming outside the road strip.
- Any new text explaining why an action was refused.

## Checks

The same rows as the note, with these additions:

- Tests: those named in changes 2 and 5; the two "always enough" rules on at least six seeds; an outcrop gives its seeded number and is gone; the player cannot enter an outcrop; the pick works with loose stones lying at the face; the spade does nothing inside a plant's footprint and works beside it; the rammer does nothing on a stone and works beside it; a place refuses a stone until its own ground is ready; exact replay still holds; the whole road can still be finished from several seeds.
- Screenshots: a whole outcrop, half-mined and nearly gone, with its stones spread around; each of the three refusals; one place paved in an otherwise undug tile; two tiles in different mixed states side by side.
- Play two whole tiles through the real controls in a deliberately mixed order, carrying stone from an outcrop.
- Speed with every outcrop mined and the stones lying loose. Say what you measured.
- Confirm the built files still make no WebAssembly request and add no sound files.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

Built on `stage/1-one-tile` after merging main `ea507da`. Verified **Stage 1 · 09 · 53efe9c**. A rebuild after this results-only commit uses the new short hash. Planner review and director play are pending.

### Rulings and builder decisions

- The director clarified that any aim at an in-reach empty paving place counts as an offer. A refusal keeps the stone in hand. Elsewhere, including the shoulder, the old set-down and toss controls apply. The director also asked that 92% cleanup protect obstructed patches and finish the traces once clear.
- Split the road into five stretches of eight. Put one outcrop near the third or fourth seam of each stretch with seeded offsets and side, clear of the heaps. Each covers its stretch's deficit plus a share of the seeded road surplus. On seed 42 the yields are 34, 33, 30, 29 and 38, with 100 stones underground. A full outcrop is 2.52 m across and 2.48 m high. The player slides around its shrinking circle with 0.18 m clearance. Only the pick looks through loose stones. The alternating, fanned releases use a 4.9 m/s base speed along the road. Hand throws are unchanged.
- Track excavation separately from compaction at each bed sample. Pressing shallow soil lowers it up to 0.045 m without making trench depth. Digging removes the firmness of only the soil cut away. Each of six places checks its own samples for depth and firmness and checks for obstructions. The tile finishes on the sixth stone. Ticks follow current readings independently and the completion effects remember first crossings. Kept the billhook and allowed empty hands to clear plants.
- The spade deflects and the plant shakes. The rammer gives a hard synthesized knock and the stone jumps in place. A rejected offer kicks up dark clay on shallow ground or pale clods on loose ground. No refusal text. Kept the completion line on tile 1 and removed the next-job instruction.

### Checks

- Node 24.22.1, `npm test` passed 37/37. Covered free order, local blockers, protected cleanup, one early place, depletion, collision, mining through stones, support, settling and exact replay including a rolling obstruction across different frame batches. Across 4,000 tiles on 100 seeds the counts for yields 1 through 4 were 997, 982, 1,010 and 1,011.
- Seeds 0, 1, 13, 42, 123456789 and 4294967295 gave 267, 275, 269, 264, 271 and 274 stones. All 240 prefix checks passed with at most four tiles of look-ahead. Rules orders finished all 40 tiles in reverse order on each seed with 240 distinct stones.
- `npm run bot` played from scratch in the old order. The first line is the baseline and the second is the corrected run.

  ```text
  439 orders sent, 55.17 simulated seconds per tile, 10 tiles finished
  449 orders sent, 68.64 simulated seconds per tile, 10 tiles finished, 70.44 seconds walking with stone
  ```

  Timed just the walking legs with a stone held. The same counter in a local copy of 08 gave 16.07 s across ten tiles. On 09 it was 70.44 s, about 7.04 s per tile or 10.3% of simulated time. The bot used 22 dug and 38 mined stones, approaching loose mined stones via the road edge. Walking excludes aiming, tool changes and working.
- `npm run build` passed without warnings. Served the static build at a nested path in Chrome. `node scripts/check-view.mjs` used keyboard, wheel, pointer lock, mouse and Escape with controlled time. Rammed before digging, offered the same stone to shallow and loose ground, paved one place before clearing, dug on tile 2 while tile 1 still had plants, then finished both. Carried six mined stones and exchanged dug stones between tiles. Verified that hands targeted the two-stone pile and the pick struck the rock through that pile at the same aim. Checked the three refusals, a toss and pickup, automatic and green hits, eight completion sounds and the tile 1 lines. No console warnings, errors, external requests or WebAssembly requests. The build contains only HTML, CSS and JavaScript. No audio files.
- Inspected 1280×720 and 1920×1080 captures in local `artifacts/fix7/screens/`, including the start, each partial job, finished road, whole, half-mined, last-stone and depleted outcrop, spread, pile, refusals, single place and mixed neighbours. Separately played 63 s of the opening from live screenshots through Chrome's sandboxed frame using right drag. Rammed, dug and rammed again, walked into the rock, backed up, mined, lifted a shed stone and saw the refusal keep it in hand on grass.
- `node scripts/check-view.mjs --speed` mined all five outcrops with 492 pick impacts. With 164 stones loose and 100 still buried, walked at 1280×720 in local Chrome. 300 distinct animation frames took 5.171 s wall time. Rendering timeline intervals were 17.2 ms median, 22.9 ms p95 and 33.9 ms maximum.
- `node scripts/check-docs.mjs` passed with these results. STATUS, DECISIONS, DESIGN and ROADMAP match main. LEARNINGS is unchanged from the incoming stage branch.

### Failures and limits

- Initial test failures included stale order assertions, a missed import and a support fixture dropping stones beyond the map with the larger yield. Updated the expectations for local work and used in-bounds drops. The first bot estimate of 64.62 s per tile cut through outcrops on diagonal walks. Added a route check and walked via the verge. Earlier refusal captures hid most of the held stone and showed the mixed beds from the wrong side. Raised the carry pose and moved the camera.
- No blocking fault seen in these runs. Collision uses a circle around the faceted outcrop, so a small gap can show. Loose stones can still stack after landing. The pick ignores them. Stone stand-ins still expand to fill places.
- Did not check the hosted page, other devices or browsers, cross-runtime replay, speaker output, all 40 tiles through browser controls, or human ten-tile pace and satisfaction. No contracts, line layout, processing or carrying aids.
