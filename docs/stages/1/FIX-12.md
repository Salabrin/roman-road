# Stage 1, fix round 12: dirt that lands

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 12** on 2026-12-31 and wrote:

> * We should be more forgiving of smaller bumps when it comes to placing tiles, whether it's dug patches or leveled patches, it's too hard to get it right now
> * At this speed to ramming the hot spot needs to be in the later half of the bar, it's too hard to hit now
> * The digging speed is too high, reduce by ~20%
> * Let's get rid of the sounds for now
> * Let's have dug dirt fly in a direction and speed that are relevant to where the player is instead of a fixed spot, we should allow this dirt to cover tiles, previously dug areas, other dirt, etc.

The decisions are [D46 and D47](../../DECISIONS.md).

## Changes

1. **Thrown dirt is real (D46).** This replaces the fixed heaps and the rule that dirt is only drawn.
   - **The throw.** The soil a stroke removes leaves the spade as a few clumps, thrown the way the player is working: forward along the line from the player through the cut, carrying on past it. Distance and spread come from tuning and the seeded source; start near two to three metres with some scatter. If the player is walking, their motion carries into the throw. The player aims the dirt by where they stand and face.
   - **The landing.** Each clump lands in the rules as loose soil, raising the ground where it falls, and then settles by the slumping already built. Soil is conserved: what is cut is what lands.
   - **Anywhere.** It may land on untouched ground, on ground already dug (which is then no longer at the floor and shows brown again), on rammed ground (which is then covered by loose soil), on loose stones (which are buried to the depth it lands), on other thrown dirt, and on laid paving.
   - **The verges.** Dirt must be able to land beside the road, since that is where a sensible player throws it. Extend what the rules track far enough onto both verges to hold it, at whatever resolution is cheap, and say what you did. Dirt thrown beyond that falls at the edge. The verges still cannot be dug, rammed or paved.
   - **On paving.** Dirt on a paving stone lies on top of it and hides it. The stone stays laid and still counts as paved. The spade removes dirt from paving without harming the stone. A stone with dirt on it cannot be lifted until it is cleared, and it does not give the faster walk.
   - **Outcrops and plants** stop dirt: it piles against a rock and around a plant.
   - **In flight** the clumps are seen flying and landing, with the small view-only clods of round 11 around them.
   - **Remove** the fixed heaps, their spacing and the clod that flew to them.
   - The automated player throws its dirt onto the verge and must not bury its own work.
2. **Forgiving paving (D47).** A stone is accepted when most of the ground under it is at the floor and firm, and what is left over is only a small bump or hollow or a small loose patch. Start with: at least 85 percent of the footprint's samples ready, and no sample more than about 5 cm off the floor. Laying the stone presses those remains flat under it. Numbers in tuning; say what you chose and how many more placements in the automated run succeed first time. The outline stays honest: solid whenever the stone would be accepted.
3. **A later green zone (D47).** The green zone always starts in the later half of the bar. It still moves every blow and still cannot be hit by a tap.
4. **Slower digging (D47).** The spade's rhythm is about 20 percent slower: from 285 ms a stroke to about 355 ms, with the beats inside it scaled to match.
5. **No sound (D47).** Remove every sound from the build for now: blows, knocks, landings, the pick. Keep the code path simple to restore; do not leave silent audio nodes running. Feedback that leaned on sound must still read by sight: the rammer's bounce on firm ground, the spade stopping on the floor and on a stone.

Pace: report the automated player's whole-road time and the split by job again. It will rise; do not tune it back down this round. The stamp for this round starts at **Stage 1 · 13**.

## Out of scope

Everything the earlier notes list, and also:

- Carrying dirt, barrows, tipping, or any job for moving dirt other than the spade.
- Dirt that harms or loosens laid paving or firm ground beneath it.
- Digging the verges.
- Any new sound.

## Checks

The same rows as the notes so far, with these additions:

- Tests: soil is conserved across a stroke and its landing; the throw goes the way the player faces and further when moving that way; dirt landing in a dug hollow raises it and it must be dug again; dirt on rammed ground lies loose on top and the firm ground beneath is unchanged once it is removed; dirt on paving leaves the stone laid, blocks lifting and is removed by the spade; a loose stone can be buried and dug out; dirt lands on the verge and stays; a stone is accepted over a small bump and refused over a large one, and the bump is flat afterwards; the green zone always starts past the middle; exact replay still holds across different frame batches; the road can be finished from six seeds.
- Automated player: before and after, split by job.
- Screenshots at 16:9 and 4:3: clumps in flight; a mound built by ten throws onto the verge; dirt thrown into a dug hollow; dirt lying on paving, and the same stones after spading it off; a stone accepted over a small bump, before and after; the bar with the green zone late.
- Play through the real controls: dig a three metre stretch throwing to one verge, then deliberately throw onto your own paving and clean it off.
- Speed while digging continuously with dirt landing. Report median, slow end and worst frame.
- Confirm no audio context is created and the built files add no image or sound files.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
