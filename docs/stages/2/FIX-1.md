# Stage 2, fix round 1: a cord with a length, and a layout you can read

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director played **Stage 2 · 01**. His words and the research on other games are in [play notes 1](PLAY-1.md). He approved the proposals there (D57).

## Changes

1. **The cord is ten metres long.**
   - A stretch is at least 3 m and at most 10 m, both in tuning. The direct line then needs at least four poles.
   - The cord is drawn as a real cord: slack when short, straightening as it lengthens, taut at ten metres. Past ten metres the far end stays at ten metres along the aim, and the preview shows the stretch that would actually be set.
   - The far gate post still closes the line, and only when it is within the cord's length of the last pole.
2. **The player plants the first pole.**
   - Taking poles shows no cord and no preview.
   - The line starts when a pole is planted at the first gate post: aiming within reach of the post shows a small marker on the post, and the click plants there. Nothing else can be planted first.
   - After that the cord runs from the last planted pole whenever a pole is in the hands.
3. **Preview the road, not a line.** While aiming with a pole in the hands:
   - the whole stretch is shown on the ground as a pale band at full road width, following the ground, with both edges drawn and the bend at the last pole joined as it will be built;
   - the cord carries a mark at each metre, and the stretch length is shown by the cord's end;
   - the band is visible over grass, bare earth and through low plants, in light and shade.
4. **Say why not.** When the stretch cannot be set, the band and cord turn red and one short reason sits by the cord's end: "too short", "too sharp", "crosses the line", "off the site", "start at the gate". Words in `src/words.ts`. A click does nothing then. "Too long" is not a refusal; the cord simply stops at ten metres.
5. **See the goal and the line.**
   - A tall banner at the far gate, readable as the destination from anywhere on the site.
   - Planted poles are tall, with a small flag, visible across the site.
   - Furrows stay as built.
6. **Resume.** Setting poles down and picking them up again, or taking more from the supply, continues from the last planted pole. Nothing restarts.
7. **Plants are solid.** Bushes and woody shrubs block walking, with a shape close to what is drawn, until cut down; a stump blocks like a low post. Tufts and fallen brush do not block. Thrown dirt and stones already collide with nothing new here.
8. Update the teaching lines so the first minute reads in order: take the contract, take poles, plant the first at the gate, walk and plant the next.

The stamp for this round starts at **Stage 2 · 02**.

## Out of scope

Everything the stage note lists. No change to pay, the ending, the site, or the paving rules. The paving-volume and gap concerns from the review are not in this round.

## Checks

- `npm test` and `npm run test:roads` (update the scripted player for the cord length and the first pole).
- Tests: no cord or preview before the first pole; the first pole plants only at the first gate post; a stretch over ten metres is clamped and one under three is refused; the far gate closes the line only within cord length; each refusal reason is reported by the rules for its case; resuming continues from the last pole; bushes, shrubs and stumps block a walking player and tufts and brush do not; exact replay holds.
- Real controls at 16:9 and 4:3: the first minute in order; lay the direct line and a detour; trigger each reason; set poles down and resume; walk into each plant kind.
- The 90 degree turn check after carrying and planting poles.
- Screenshots: poles in hand before the first pole; the marker on the gate post; the band and cord at 4 m, at 10 m taut, and aimed past 10 m; each red reason; the banner from the first gate; flagged poles along a set line; the band over grass, over woods and in shade.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

2027-01-01 · Stage 2 · 02 · game commit `c9cedc3` on `stage/2-contract-line`. The delivery commit adds these results and supplies the final Git suffix.

### Director's answers

- No band or cord before planting at the first gate. A wrong click briefly shows “start at the gate”. Keep the teaching line and the marker on the post.
- Hand reach still applies to the actual end of the cord. When the player has walked too far, keep the clamped preview and cue them to move closer.

### Builder choices

- The first pole uses one from the bundle. The gate remains the fixed start. The marker uses the existing 3.5 m gate snap and requires the player to be within reach of the post. An incorrect first click gets 1.6 seconds of feedback. A replacement between existing poles is limited by both ten-metre cords.
- The metre marks follow horizontal distance along the stretch. The cord sags less as it approaches ten metres. The band samples ground height and shares the proposed bend geometry with the furrows. The 7.4 m destination banner has a folded side. Stakes are 2.9 m tall.
- Each remaining bush stem blocks a radius of 29 cm, a woody shrub 53 cm and a stump 15.5 cm, plus the existing 18 cm player radius. Walking can slide around them. No change to thrown objects, paving, pay or the ending.

### Checks

- `npm test` passed 86/86 in 19 s. Includes the empty start, five reasons, inclusive 3 and 10 m limits, a four-stretch direct line, gate beyond ten, both ways of resuming, two-sided repairs and plant collisions before and after cutting. TypeScript and Vite passed. Checked the 14 rules files for browser and rendering dependencies and the production assets for test hooks.
- `npm run test:roads` passed 1/1, 48 s initially and 55 s with verbose output during the browser checks. Seed 42 built 6.88 m in two stretches and reached the summary. Exact replay passed. Compared with 01, 1,237 orders became 1,238 for the first pole. Still 117 placements, 480 coins, 70 casual offers and 2 refusals, both at the edge.
- Headless Chrome with pointer lock, 1280 × 720 and 1024 × 768, seed 42. `scripts/check-paving.mjs` ran with `--direct`, `--loop` and `--camera`. Checked each teaching line in order, first click away and at the gate, each refusal and unchanged pole count on refusal. Set 39.6 m through the woods, walking around the dense part to plant from the other side. An aim beyond ten set exactly ten. A nearby aim with the clamped endpoint behind and out of reach set nothing. Pulled, replanted and recovered a dropped bundle to continue the 44.3 m detour. The rules also checked taking a fresh bundle.
- Walked into the bush, woody shrub and cut stump. Stopped about 76, 71 and 33 cm from their centres respectively. Crossed a tuft and fallen brush. Repeated the tool actions on a diagonal. After carrying and planting poles, turns measured ±89.9544° with zero roll, including the pitch and return checks. Walking, aim and footprints agreed with the heading.
- Replayed the same input recordings with `--static` against the production build at both sizes. All six replays passed with matching progress text and no console warnings or errors. The camera checks also passed on the rendered production view matrices.
- Inspected local captures in `artifacts/stage2/screens/` and `artifacts/stage2/static/`. See `before`, `marker`, `four`, `taut`, `past`, `distant`, `overshot`, `wrong-start`, `short`, `sharp`, `site`, `cross`, `banner`, `flags`, `taut-woods` and `shade` at both sizes. For shade the observer reduced the light to 32% temporarily. There are no cast shadows on the site. The production replay uses normal lighting.

### Failures and limits

- The original walk passed right through the bush. The new rule tests also failed against the old automatic start. The first ten-metre camera aim rounded to 9.9 m, so the capture aims just beyond ten and the placement check measures the accepted length. The old tool script got stuck on a plant en route to the block. It now finds a walkable approach and sends real movement keys.
- No full-length paving run, human play verdict, published iframe, other browsers or phone. Did not test every seed, every possible sightline to the banner or a separate preview over an excavated bed. The known paving volume and gap issues remain out of scope.
