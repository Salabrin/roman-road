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

To be filled in by the builder.
