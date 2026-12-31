# Review of stage 1, fix round 13, by the planner

2027-01-01. Reviewed `stage/1-one-tile` at `b10d78f` against [FIX-13](FIX-13.md). The published build shows stamp **Stage 1 · 14 · b10d78f**; the builder's checks ran on `d17488f`, and only the results changed after it.

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the builder's results against the fix note.
- Ran on Node 22.24 from a clean install: `npm test` 64/64 in one run (about six and a half minutes), `npm run bot` printed `3030 orders sent, 2433 cuts, 264 prints, 36 m paved in 2315.31s` with the same split by job, `npm run build` passed with no warnings, `node scripts/check-docs.mjs` passed. These match the builder's results.
- The rules import no engine or browser code. The built files are HTML, CSS and JavaScript only. STATUS, DECISIONS, DESIGN and ROADMAP on the branch equal `main`.
- Republished the built files to the play link in STATUS.

## Against the fix note

All eight changes are reported and tested: forgiving paving, a dark tone for firm ground, dirt landing together 3 m from the cut, mounds that rest at 35 degrees (ten loads make a bank 2.55 m wide and 0.63 m high), thrown dirt diggable anywhere, tracking out to 14.4 m on every side with no line in flight, walking on the real surface with a 55 cm step and a 36 degree climb, and a held stone set down on changing tool.

The director told the builder that the 8 cm cap holds even for one isolated spot.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | **Why paving was refused.** The builder measured 18 offers on build 13: 7 refused, and every one because something under the stone stood more than 5 cm off, with heights from 6.6 to 39 cm. Only two were also short on ready area. So the trouble is mostly lumps of undug soil and landed dirt left behind, not a strict rule. Three of the seven now pass; four would still fail at the 8 cm cap. | Paving may still feel hard. A refusal now marks the failing ground with orange dots; ask at play whether that makes the fix obvious. If not, the next step is to help the player dig clean, not to loosen the rule further. |
| 2 | The whole road takes the automated player 38 min 35 s, up from 31 min 10 s. Digging is 14 and a half minutes and walking 11. It makes 2,433 cuts, 600 more than before, cleaning up traces of dirt. | The time has nearly doubled since the 20 minute target was met in build 12. The road length or the dirt needs a decision at the verdict. |
| 3 | The tests now take six and a half minutes to run. | Tell the builder to split quick tests from whole-road tests next round. |
| 4 | The escape check is local; not every way of being walled in by dirt was tried. | Carry; report if stuck. |
| 5 | Frames while digging: 17 ms median, 23 ms slow end, worst 40 ms. | Carry. |

## Not checked

- I did not look at this build running. Nobody but the director has seen it in the real play page.
- The whole 36 m has not been played by hand by anyone.
- Human pace and feel. That is the fun question.
