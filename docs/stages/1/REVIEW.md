# Review of stage 1 by the planner

2026-12-31. Reviewed `stage/1-one-tile` at `04a586b` (game commit `d326116`, stamp **Stage 1 · 02**) against the [note](NOTE.md).

## Outcome

Built, and fit for the director to play. Not accepted: that is the director's call after playing.

## What I checked and how

- Read the rules (`src/rules/road.ts`), the tuning, content and words files and `src/main.ts`.
- Ran on Node 22.24 from a clean install: `npm test` 7/7, `npm run bot` printed `270 orders sent, 53.3 simulated seconds per tile, 10 tiles finished`, `npm run build` passed, `node scripts/check-docs.mjs` passed. These match the builder's results.
- Published the built files to the play link and looked at one screenshot of it starting inside the hosting frame: the strip, village, town, hands, tool, heads-up display and stamp were all drawn, with no console errors.

## Against the brief

- Scope is met: 40 grass tiles, first-person walking, four tools on keys 1 to 4 and the wheel, jobs in order per tile with tiles independent, the road forming, the heads-up display and the stamp.
- Nothing out of scope was added. No money, forest, workers, sound or physics library.
- Boundaries hold. The rules import no Babylon or browser code and use no randomness or clock. The view sends orders carrying raw input (which clump, milliseconds held, meter position) and the rules decide the result.
- One home each for tuning, content and words.

## Findings

| # | Finding | What to do |
|---|---|---|
| 1 | Digging can be beaten by tapping. Any release outside the zone gives half a scoop, including an instant one, so twelve taps beat six timed scoops. This is a flaw in the note's rule, not in the build. | Carry to the verdict. Proposed fix: a release below a minimum fill gives nothing. |
| 2 | The rammer can partly hide a bump near the edge of view. | Carry to the verdict. |
| 3 | The page has an empty `<title>`. | Fix in the next round. |
| 4 | The build stamp is a hand-typed string in `src/words.ts`. It will go stale if a build is made without editing it. | Fix in the next round: keep the stage and number, add the short commit at build time. |
| 5 | The builder added rows A9 and A10 to DECISIONS and rewrote STATUS and LEARNINGS. The content is sound and A9 and A10 stand. | From now on the builder records its own decisions in the stage note; the planner carries them into DECISIONS and STATUS. |
| 6 | The README asks for Node 24; the build and tests also pass on Node 22.24. | No action. |

## Not checked

- I did not play a tile through inside the hosting frame. Whether the frame allows mouse capture, or the game falls back to holding the right button to look, is unknown until the director opens it.
- The line shown when all 40 tiles are finished has not been seen in a browser by anyone.
- Human pace and feel. That is the fun question.
