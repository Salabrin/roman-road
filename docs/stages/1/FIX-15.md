# Stage 1, fix round 15: packed earth with texture, a better pick, and dressing stone

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 15** on 2027-01-01 and wrote:

> The difference between packed and unpacked terrain is way clearer, not a fan of the packed earth look though because it just looks completly flat with no texture
> Also let's improve the mining animation and pick
> Let's also include the next improvement in the roadmap, do the fixes and a feature

The decision row is [D50](../../DECISIONS.md). The feature is the ROADMAP's next row, processing stone (D36). Its form below is the planner's proposal; the director judges it by playing.

## Fixes

1. **Packed earth has texture.** Keep what works: loose ground is rough, firm ground is level, and the two are told apart at a glance and in a grey screenshot. Firm ground must stop looking like a blank sheet. Give it the surface of real rammed earth:
   - fine grain and small stones pressed flush into the surface;
   - soft mottling in tone, patches a little darker or lighter, as damp and dry earth;
   - the round rammer prints readable as faint overlapping rings with slightly raised edges;
   - a few hairline cracks.
   All of it low and tight: no clods, no hollows, nothing that casts the shadows loose ground casts. Drawn surface only; the rules' heights, footing and the paving test do not change.
2. **The pick and its swing.**
   - The tool: a recognisable pick. A wooden haft of believable length held in both hands, an iron head with a point on one side and a flat or chisel end on the other, sized to the hands. No parts off-screen or detached at any window shape from 1:1 to 21:9.
   - The swing: a wind-up back over the shoulder, a fast strike with weight, a visible stop as the point bites the rock, a short recoil, then back to ready. The point lands on the aimed spot of the outcrop, not in the air in front of it.
   - The rock answers: chips and dust fly from the point of contact, a crack or scar shows where it hit and builds up over blows, the outcrop shudders, and the view takes a small jolt. When a stone comes free it visibly breaks off from where the pick struck.
   - Hold to keep striking, as now. Timing in tuning; do not slow the yield per second by more than a tenth. No sound.

## Feature: dressing stone

A rough stone has to be dressed before it can be laid.

1. **Rough stones.** Every stone from digging and from outcrops is now a rough stone: a lumpy, irregular block, clearly not a paver. It is lifted, carried, thrown and stacked as stones are now. Offered to the road, it is refused, and the refusal is shown in the world the way other refusals are, with no new text beyond the one teaching line.
2. **The hammer.** A new tool on key 6, a mason's hammer. Aim at a rough stone resting on anything within reach, hold the button, and the hammer strikes on its own rhythm as the spade and pick do. No timing game.
3. **The stone changes under the blows.** Start with four blows of about 450 ms. Each blow knocks chips off and the stone visibly steps from a lump towards a flat slab with squared sides. After the last blow it is a paving stone, the same size and behaviour pavers have now. Releasing early keeps the progress on that stone.
4. **One rough stone makes one paver.** Supply numbers do not change. The stone stays where it lies while dressed; it does not jump, and its physical shape changes in the rules at the moment of the last blow, deterministically.
5. **Anywhere.** Stones can be dressed at the outcrop, on the verge or beside the gap they are meant for. A stone in the hands is not dressed; switching to the hammer sets it down, as tool switching does now.
6. **Seen, not told.** Rough and dressed stones are told apart by shape from several metres. The job list gains one line. One teaching line the first time, in `src/words.ts`. Nothing said about Roman practice.
7. **Laid stones.** A lifted paver stays a paver.
8. **Automated player.** It dresses every stone. Report dressing as its own job in the time split.

Rules stay pure and seeded. Numbers in tuning, words in words. The stamp for this round starts at **Stage 1 · 16**.

## Out of scope

Different paver shapes, fitting stones to gaps, stone quality, breaking a stone by a bad blow, a workbench, crafting menus. No change to digging, ramming, dirt, walking or the paving rule. Sound stays off.

## Checks

The same rows as the notes so far, with these additions:

- Tests: a rough stone cannot be laid; four blows make a paver and three do not; progress is kept across a release; a held stone is not dressed; supply still lets the road be finished from six seeds; exact replay still holds. Long ones go in `npm run test:roads`.
- Automated player: whole-road time before and after, split by job, with dressing.
- Screenshots at 16:9 and 4:3: firm ground from standing height and close, in light and in trench shade, beside loose ground, and the same pair in grey; the pick at rest, at wind-up and at contact; the outcrop before and after ten blows; a stone at each dressing step; rough and dressed stones side by side from five metres.
- Play through the real controls: mine, carry, dress and lay three stones; try to lay a rough one.
- Frame times while digging, as in round 14. Say whether the 34 ms figure can come down cheaply; do not spend the round on it.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
