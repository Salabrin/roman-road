# Review of stage 1, fix round 12, by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `1edad43` against [FIX-12](FIX-12.md). The published build shows stamp **Stage 1 · 13 · 1edad43**; the builder's checks ran on `f729bf3`, and only the results changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the builder's results against the fix note.
- Ran on Node 22.24 from a clean install: `npm test` 56/56, `npm run bot` printed `2417 orders sent, 1820 cuts, 264 prints, 36 m paved in 1870.40s` with the same split by job, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- The rules import no engine or browser code. The built files are HTML, CSS and JavaScript only. One engine file still contains the words for audio; the builder reports that no audio context is ever created, and the game's own sound code is gone. STATUS, DECISIONS, DESIGN and ROADMAP on the branch equal `main`.
- Republished the built files to the play link in STATUS.

## Against the fix note

All five changes are reported and tested.

- **Dirt.** Each stroke throws four clumps 2.65 to 3.05 m forward of the cut, with scatter and a share of the player's own motion. They land as loose soil in a layer the rules track over the road and 3.6 m of each verge, and settle by slumping. Soil is conserved. Rocks and plants stop it. Dirt on a paving stone leaves it laid, blocks lifting and the faster walk, and is spaded off. The fixed heaps are gone.
- **Paving** accepts 85% ready ground with nothing more than 5 cm off, and presses the rest flat.
- **Green zone** starts between 51% and 78% of the bar.
- **Spade** strokes every 355 ms.
- **Sound** is removed.

The builder reports a ruling from the director during the round: a loose stone can be picked up by any visible part, a fully buried one must be uncovered, and on the verge the spade may clear only the dirt directly over a stone. This is the builder's report of his words; it is recorded here and not as a numbered decision.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | The whole road takes the automated player 31 min 10 s, up from 20 min 37 s. Digging is 11 minutes. Walking and carrying are 11 and a half minutes, more than doubled, because the player now moves to aim each throw across the road and keeps found stones behind the start so they are not buried. | The main question at play: is managing the dirt good work or a tax? A shorter throw, or stones that shrug off dirt, would cut it. |
| 2 | The forgiving paving could not be shown to help in the automated run, which never leaves a bump. It was shown on one prepared bump of 2.4 cm. | Judge at play; this was a complaint about human play. |
| 3 | Tall banks of dirt look pointed, and clumps can overlap in flight. | The builder's caveats; judge at play. |
| 4 | Dirt cannot leave the tracked area; at 3.6 m out it piles at the edge. | Carry. |
| 5 | Frames: 17 ms median, 23 ms slow end, worst 29 to 40 ms while digging. | Carry. |

## Not checked

- I did not look at this build running. Nobody but the director has seen it in the real play page.
- The whole 36 m has not been played by hand by anyone.
- Human pace and feel. That is the fun question.
