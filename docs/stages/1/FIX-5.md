# Stage 1, fix round 5: feedback and feel

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s `docs/STATUS.md` and `docs/DECISIONS.md` as they are on `main`.

## Why

The director played **Stage 1 · 06** and wrote [play notes 4](PLAY-4.md) on 2026-12-31, which also record what other games do. He approved the planner's proposals: [D29 to D33](../../DECISIONS.md).

The stage's fun question is unchanged: are ten tiles by hand satisfying, and do the four jobs feel different?

## Changes

1. **Letting go of a stone is a short throw (D29).**
   - With a stone in the hands, a click tosses it along the line of sight in a low arc. On level ground, looking straight ahead, it lands about a metre and a half away. One fixed strength in tuning; no charging.
   - Looking down near the feet must set the stone down almost in place, so a pile can still be built deliberately. Say how you achieved this.
   - The toss is an order in the rules and replays exactly, like the rest of the stone physics (A12).
   - Aiming at an empty paving place in a rammed trench, within reach, still sets the stone there instead of throwing (D27).
   - A thrown stone must never come to rest hidden inside a dirt heap. Choose the cheapest way that works, such as making the heap solid to stones, and say which.
2. **Rammer: hold, then let go in the green (D30).** This replaces hold-to-ram.
   - Pressing and holding raises the rammer. While it is held, a marker runs once along a bar near the crosshair. Letting go brings the rammer down at the point aimed at.
   - A green zone sits on the bar. Letting go inside it gives a fast blow that firms the ground more than an ordinary blow: about one and a half to two blows' worth, in tuning. The blow should look and sound harder, and the ground should react more.
   - The green zone is at a new place on the bar for every blow, drawn from the seeded random source in the rules, never from the view. Keep it away from the very start of the bar so that a tap cannot hit it.
   - Letting go outside the green is an ordinary blow, the same as now. There is no penalty. If the marker reaches the end, the rammer stays raised and waits; letting go then is an ordinary blow. The rammer never strikes by itself (answered to the builder's question, 2026-12-31).
   - The rules decide whether a release was in the green, from the hold time the view sends. Sizes and speeds live in tuning. Start with a green zone of about a fifth of the bar and a run of about one second, then tune by feel.
3. **In or out of range (D31).**
   - The crosshair has two clearly different states: a faint dot when nothing workable is in reach, and a bright ring when the current tool can act on what is aimed at.
   - A stone or plant aimed at within reach gets an outline or a clear highlight.
   - For digging and ramming, a mark on the ground shows the spot that will be worked, only while it is in reach.
   - Aiming at something workable that is just out of reach shows the faint dot and the words "Step closer".
4. **Digging animation (D32).** The director said it "looks more like sweeping now". While the button is held, loop three beats: drive the blade down into the ground, lever back, lift and toss a clod toward the tile's heap. The ground drops on the drive, and the clod is seen to land on the heap. Keep the spade and hands fixed to the view. View only: the rules and the pace of digging do not change.
5. **A clear end to each job (D33).** When a job finishes on a tile:
   - Any last traces finish themselves, as the thresholds already allow; say what the thresholds are.
   - The tile flashes once, clearly on purpose and only at this moment. No other flash may appear while working (the earlier green flash under the rammer was read as a bug).
   - One short sound plays. Make it in code; add no sound files (A13). A harder sound for a green rammer blow is welcome on the same terms. Sound starts only after the player's first click.
   - A line appears for a few seconds saying what was done and what comes next, such as "Dug. Now ram." All words go in `src/words.ts`.
   - The job list ticks that job for that tile.

Keep the pace near 45 to 60 seconds per tile, measured with the automated player; record any tuning you change. The stamp for this round starts at **Stage 1 · 07**.

## Out of scope

Everything the earlier notes list, and also:

- Charged or aimed throws, throw damage, stones that break.
- Any penalty, combo, streak or score for the rammer's sweet spot.
- Timing on the spade. Digging stays hold to dig (D21).
- Music, ambient sound, footsteps, or any sound beyond job-done and the rammer's blow.
- New art. Stand-in shapes only.

## Checks

The same rows as the note, with these additions:

- Tests: a release in the green firms more than a release outside it; a miss equals an ordinary blow; the green zone differs from blow to blow and is the same for the same seed; a tap cannot land in the green; a toss on level ground lands near the tuned distance; a toss aimed down lands near the feet; the same seed and orders still give the same resting positions; no stone rests inside a heap; the whole road can still be finished from several seeds.
- Automated player: say how it rams (always missing, always hitting, or a mix) and give before and after with each summary line that moved.
- Screenshots: the bar with the marker and green zone; both crosshair states; an outlined stone; the ground mark; "Step closer"; the three digging beats; the job-done flash and line.
- Play one whole tile through the real controls.
- Confirm the built files still make no WebAssembly request and add no sound files.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

2026-12-31. Checked **Stage 1 · 07 · 2a6b83e** on `stage/1-one-tile`. Merged main `78b6c38` in `628c91a`, taking STATUS and DECISIONS byte for byte from main. Rules and tests are in `2b0ecde`. Only these results follow the tested build.

### Choices and tuning

- The toss order sends the player's position and sight point. The rules launch from hand height at 2.35 along the sight line with 0.84 upward lift. Directly ahead on level ground I measured 1.534 m to first contact and 1.536 m to rest. Looking down at a surface within 1.2 m horizontally and within reach releases vertically over the contact, including on another stone. An empty paving place in reach takes priority. A tapered static collider grows with each heap and lifts stones clear of new soil. It affects stones alone.
- The director clarified that the marker waits at the end until release. One press gives at most one blow, aimed on release. The marker takes 1 s. The green fifth starts between 18% and 76%, shifting at least 13 percentage points on each blow from the seeded rules sequence. A hit does two ordinary blows' work with impact at 165 ms and a 350 ms stroke, stronger dust and a deeper, louder thump. Ordinary impact is at 360 ms with a 550 ms stroke.
- The spade still runs at 550 ms per stroke. The ground drops at 245 ms, the shaft levers back to 365 ms and the clod leaves the blade at 455 ms. Its flight lasts 510 ms, overlapping the next stroke.
- Clear needs every clump cut. Dig needs 92% of the bed at depth, all buried stones removed and the trench free of returned stones. Ram needs 92% fully firm. The remaining shallow or loose samples finish automatically. Laying needs all six places filled. Each first completion per tile gets one 440 ms gold flash, one synthesized sound, a 2.8 s line and a tick. Recovering a stone tossed back in does not repeat the completion effects.
- The crosshair changes from dot to ring. Gold highlights identify reachable plants and stones. Four ground marks bracket the tool contact. The list follows the tile in view and keeps the last tile while looking at the shoulder.

### Checks

- Node 24.22.1, `npm test` passed 25/25. Covered green, miss, tap and full bar, seeded zone changes, level and downward releases, stacking, exact replay of settling positions and rotations, throwing into a heap and digging a heap up under a stone, threshold cleanup and all 40 tiles on six seeds.
- `npm run bot` used orders from a fresh start. It walks close to set stones down. Across four ram areas it alternates a centred green release with two ordinary taps. The lines below are the baseline, the initial random redraw and the final single draw that excludes the previous zone's vicinity.

  ```text
  431 orders sent, 55.53 simulated seconds per tile, 10 tiles finished
  411 orders sent, 57.51 simulated seconds per tile, 10 tiles finished
  411 orders sent, 57.57 simulated seconds per tile, 10 tiles finished
  ```

- `npm run build` passed without warnings. Served the built files at a nested static path. Chrome through `node scripts/check-view.mjs` used keyboard, wheel, pointer lock, mouse and Escape with controlled time. Paved three tiles, exchanging stones across two. Checked both sides of reach, an airborne toss and pickup, deliberate stacks, middle pickup, green and ordinary impacts and each completion. Holding for over two seconds left the marker at 100% with no strike until release. The first tile recorded four completion and six impact oscillator starts on a running Web Audio context, none before clicking. No console warnings, errors, page exceptions, external requests or WebAssembly requests. The build contains only HTML, CSS and JavaScript, with no audio files.
- Inspected 25 pairs at 1280×720 and 1920×1080, including each partial job, range states, highlight, meter, flashes, lines and three paved tiles. Also inspected the clod in flight and landing. The bed colour check sampled two ordinary strikes without green pixels in the bed. Local captures and logs are under `artifacts/fix5/`, with paired views in `screens/`.
- Separately played one tile in real time from live screenshots through Chrome's opaque frame, using right drag, WASD, tool keys, clicks and holds. Tossed to both shoulders, stepped closer to stack, held past the end, tapped, released in green and paved from the piles. Saw 1/40, all four ticks and the next-job line. Captures are in `artifacts/fix5/live/`. Pauses for inspection make this unsuitable for pacing a person.
- `node scripts/check-docs.mjs` passed with these results in place.

### Failures and limits

- A test caught an early return before firm-bed cleanup. Moved cleanup before the return. The build exceeded the chunk warning limit. Grouping meshes or shaders did not fix it. Splitting Babylon materials did.
- Initial material highlights and flashes were barely visible. Changed the meshes' vertex colours temporarily and checked their restoration. The first colour scan included grass beside the right-hand ram area. Ran the two ordinary blows on the left with the original bed scan and zero-green requirement. Adjusted the camera for digging captures to keep both the work and the landing in frame.
- No blocking fault seen. The clod can leave the view when looking steeply down. Stand-in stones still grow to fill paving places. Checked audio events, not speaker loudness or how the effects feel. Did not check the hosted page, other browsers, cross-runtime replay, the final 40th-tile line in Chrome or human ten-tile pace and satisfaction. Planner review and director play remain pending.
