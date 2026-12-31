# Stage 1, fix round 14: no crumbs, and earth that looks packed

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 14** on 2027-01-01 and wrote:

> * Agreed about the fix, let's make it so a dig/temper can't leave a patch under a certain size loose and that'll help a lot (paving is still too hard)
> * Rammed ground being darker is very helpful but looks bad. I'm wondering if we can just have the dug layer a lot more uneven and then the compact layer a lot more even and if that will help. We can also do a difference in color but it should be realistic not turn colors completely like it does now.

"The fix" is the planner's reading of your measurement in round 13: stones were refused because lumps were left behind, not because the rule was strict. The decision row is [D49](../../DECISIONS.md).

## Changes

1. **A stroke or blow finishes small leftovers beside it.**
   - **Digging.** After a spade stroke, look at the ground around the cut, out to about a metre. Any patch that is still above the floor, is small (start with up to about 35 cm across), and is surrounded by ground already at the floor, is taken down to the floor by the same stroke. Its soil joins the stroke's throw. This also takes thin or small leftovers of landed dirt lying on the floor.
   - **Ramming.** After a blow, any small loose patch within about a metre that is surrounded by firm ground is firmed and flattened by the same blow. The same for a small shallow dent between prints.
   - **Not across obstacles.** A patch held by a plant or a stone is left alone until the plant or stone is gone, as before. A patch at the edge of undug ground is not "surrounded" and is left: this cleans up crumbs, it does not dig for the player.
   - **Seen happening.** The leftover visibly crumbles or presses flat with the stroke, with its own small puff, so the player sees why it went.
   - In the rules, at the moment of the stroke, deterministic. Sizes and distance in tuning.
   - Report, from the same kind of measured real-control runs as round 13: how many offers are refused now, and what the remaining refusals are.
2. **Paving rule.** Keep round 13's rule and the 8 cm cap the director chose. If the measured runs still show refusals from single lumps left in the middle of ready ground, say so and say what size they are; do not loosen the rule on your own.
3. **Loose ground much rougher, firm ground much flatter.** The difference must be readable from the shape of the ground alone.
   - **Loose** dug ground and landed dirt: strongly uneven. Clods of several sizes up to fist and head size, hollows between them, clear small shadows at any time, visibly crumbly. More relief than now by a wide margin, in the drawn surface and in the player's footing only if cheap.
   - **Firm** ground: very even. Flat, tight, almost smooth, with only faint traces of the round prints. No clods, no small shadows.
   - The boundary is where the roughness stops, sharp enough to follow by eye from standing height.
   - If the rules' loose relief has to rise for this, keep paving's readiness test working on the real floor and say what changed.
4. **Tone: packed earth, not paint.** Remove the dark grey-brown tone. Firm ground is the same earth as the loose floor beside it, only slightly darker and a little more even in colour, as soil looks when it is pressed tight and its crumbs no longer catch the light. A person should read it as the same material in a different state. Keep brown topsoil and the pale floor as they are.
   - Check the three looks side by side in light and in trench shade, and check the hardest pair, loose floor against firm floor, with the colour taken out (a grey version of the screenshot): they must still be told apart by surface alone.
5. **The teaching line** in `src/words.ts` goes back to surface words: brown means dig, rough means ram, flat means pave.
6. **Tests that take minutes.** `npm test` now takes six and a half minutes. Split it: `npm test` runs the quick rules tests in well under a minute, and a second script, `npm run test:roads`, runs the whole-road and long replay tests. Both must pass before you report. No test is dropped or weakened.

Pace: report the automated player's whole-road time and the split by job. The clean-up should give some time back; say how many cuts it saved. The stamp for this round starts at **Stage 1 · 15**.

## Out of scope

Everything the earlier notes list. No change to throws, mounds, walking, stones or outcrops. Sound stays off.

## Checks

The same rows as the notes so far, with these additions:

- Tests: a small lump surrounded by floor goes with a nearby stroke and its soil is conserved in the throw; a large lump does not; a lump at the edge of undug ground does not; a lump under a plant or stone does not; a small loose patch surrounded by firm ground is firmed by a nearby blow and a large one is not; exact replay still holds; the road can be finished from six seeds.
- Automated player: before and after, split by job, with cuts and blows.
- Measured real-control runs as in round 13, at both sizes: offers, refusals and their causes.
- Screenshots at 16:9 and 4:3, from standing height and from above, in light and in trench shade: loose floor beside firm floor; the same in grey; the three looks side by side; a leftover lump before and after the stroke that takes it; a loose patch before and after the blow that firms it.
- Play through the real controls: dig, ram and pave three metres without deliberately tidying, and count refusals.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
