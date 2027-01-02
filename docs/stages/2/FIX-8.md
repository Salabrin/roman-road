# Stage 2, fix round 8: clearing faster

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director played **Stage 2 · 08** and wrote:

> Feels way better but takes way too long to remove every plant, let's speed it up

The aim and the cues from round 7 stay. This round cuts the time to remove a plant completely: cut, clear the pieces, get the roots out. The numbers are the planner's starting values, in tuning.

## Changes

1. **Measure first.** For each plant kind on seed 42, time a complete removal by a simple player, from the first blow until the ground there can be dug and paved: blows, grabs, throws, spade strokes, pulls and seconds, split by step. Report before and after. **Target: half the time or less for each kind.**
2. **A quicker billhook.** The swing cycle goes from 420 ms to about 300 ms, keeping wind-up, contact and recovery readable.
3. **A low blow fells.** A blow at the base of a rockrose severs every stem it crosses, as now. On a lentisk a low blow at the trunk notches it and the second fells the whole plant above the cut in one piece, branches and all; the trunk need not be last. Cutting branches one at a time higher up still works.
4. **Fallen pieces are quick to clear.**
   - One grab gathers every cut piece within about 1.5 m, so one plant's brush is one armful. A felled lentisk is carried as one piece.
   - Report whether cut brush lying in the planned zone blocks digging, ramming or paving. Keep that as it is; just make it quick to remove.
5. **Roots come out sooner.** A lentisk stump can be pulled once about half the soil around it is dug, down from about three quarters, and the first spade stroke beside it still counts as prying. A rockrose's root leaves with the spade stroke that digs there, like the grass crown.
6. **Re-rammed ground turns grass coloured.** Ramming ground that is already firm sets the print field to the distance from the print's edge (`bed.ts`), and `surface.ts` blends to the grass colour above 0.16, so firm ground shows grass colour near the middle of a print. Read in the code, not seen running. Reproduce, fix, and add a test that firm ground never takes the grass colour.

The stamp for this round starts at **Stage 2 · 09**.

## Out of scope

Plant shapes, sizes, counts and surfaces. Everything else.

## Checks

- `npm test` and `npm run test:roads`.
- Tests: the swing time; a low blow's result on each kind; one grab gathers a plant's pieces; the pull threshold; the rockrose root leaves with the stroke; firm ground keeps its colour value after more ramming; exact replay holds.
- Real controls at 16:9 and 4:3: remove one of each kind completely; ram firm ground again and look at it. The 90 degree turn check carrying a felled lentisk.
- Screenshots: a felled lentisk whole on the ground and in the arms; re-rammed ground before and after the fix.

## Recording

Write results in a "Results" section at the end of this file, with the timings, your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
