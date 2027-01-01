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

To be filled in by the builder.
