# Stage 2, fix round 9: a trunk to aim at, and brush gathered by the armful

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director played **Stage 2 · 09** and wrote:

> * The taller plants take too many steps to destroy
> * I want a more realistic collection for the cut plants, with a max capacity as well, suggest how we can make it look more realistic

and, asked which steps: "I'm not even talking about the soil step, just the body removal. It takes a lot of time."

Cutting a lentisk takes 2 blows aimed at the trunk base, about 5 aimed at the middle and up to about 11 from the top down; nothing but one line of text points at the trunk. He agreed to the changes below (D63). The collecting is a trial, to be judged in play. Numbers are the planner's, in tuning.

## Changes

### The lentisk

1. **A trunk you can see.** The lentisk has about 30 cm of bare trunk between the soil and its lowest branch or leaf, clearly visible from standing height on every side. Overall height and spread stay. Collision follows.
2. **The trunk is the guide.** With the billhook aimed anywhere on a lentisk whose trunk stands, and the blow would sever nothing, the guide pulse is at the trunk base, not the nearest branch.
3. **Branches take one blow.** No branch needs a notch. Only the trunk takes two blows: notch, then the whole plant above falls in one piece. Report blows for the three aims (base, middle, top down) before and after; the target is 2, about 3, and at most 7.

### Gathering cut plants

4. **Piece by piece.** With empty hands, holding the button takes the cut pieces within reach one after another, about five a second, nearest the aim first. Each visibly travels into the crook of the left arm, and the bundle in the arms is made of those actual pieces, growing as they arrive. Releasing the button stops.
5. **A limit by bulk.** Each piece has a bulk: a grass sheaf 1, a rockrose stem 1, a lentisk branch 4. The arms hold 8. A piece that does not fit is not taken; the full bundle visibly fills the arms, and a piece refused shifts on the ground and stays. No text needed beyond the existing prompt.
6. **A felled lentisk is dragged.** It cannot be gathered. Empty hands take it by the trunk end; it trails behind the player over the ground, turning to follow, at walking factor 0.6. Letting go leaves it where it lies. It does not pass through plants, stones, the cradle or buildings; if it snags, the player is slowed to a stop rather than the piece clipping through.
7. **Throwing makes a heap.** A thrown armful separates in the air and lands as its loose pieces around the aimed spot, within the existing throw range. Pieces landing on pieces lie on top; a heap builds where brush is dumped.
8. **A little weight.** Walking factor falls evenly from 1 with empty arms to 0.85 with a full armful.
9. Pieces on the ground block digging, ramming and paving as now. The armful stir from round 8 shows only the pieces that will fit.

The stamp for this round starts at **Stage 2 · 10**.

## Out of scope

The stump and soil steps, the other two plants' shapes, leaf surfaces. Everything else.

## Checks

- `npm test` and `npm run test:roads`.
- Tests: the bare trunk height on many seeds; the guide target; one blow per branch, two for the trunk; pieces are taken in order at the stated rate and stop at capacity; bulk sums; a felled lentisk cannot be gathered and follows a dragging player without passing through obstacles; a thrown armful lands as the same pieces; the speed factors; exact replay holds.
- Report: blows for the three aims before and after; the time and actions to clear the cut pieces of one rockrose and one lentisk before and after.
- Real controls at 16:9 and 4:3: fell a lentisk from each of the three aims; gather a rockrose and a cut-up lentisk; fill the arms; drag a felled lentisk round a plant and a stone; throw three armfuls onto one spot. The 90 degree turn check with a full armful and while dragging.
- Screenshots: the lentisk's trunk from standing height; the trunk guide; an armful at half and full; a piece refused; a lentisk being dragged; a brush heap.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
