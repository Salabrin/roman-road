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

2027-01-02 · Stage 2 · 10 · gameplay commit `30b760f` on `stage/2-contract-line`. Director play pending.

### Cutting and removal

I ran `node scripts/brush.mjs` on builds 09 and 10. For each aim I used seed 42, lentisks 1, 52 and 70 in isolation, each from north, south, east and west. Base aims at 13 cm. Middle works across the forks at 46 cm, then the trunk. Top starts at 1.15 m, works down through 89 and 68 cm and then uses the middle sequence.

| Aim | 09 blows (12 trials) | 10 blows (12 trials) | 10 mouse run at both sizes |
| --- | --- | --- | --- |
| Base | 2 | 2 | 2 |
| Middle | 4–5, mean 4.5 | 3 | 3 |
| Top down | 7–8, mean 7.5 | 6 | 6 |

The new limit makes clearing cut pieces slower. These are simulated times from the start of pickup through the last throw or release. I excluded cutting, switching tools, aiming, walking between loads and stump work. Each throw takes 300 ms. Each new pickup takes 200 ms within a continuous hold. Build 09 gathered the entire plant in one 300 ms grab.

| Already cut, seed 42 | 09 actions and time | 10 actions and time |
| --- | --- | --- |
| Rockrose 0, 12 stems | 1 grab + 1 throw, 0.60 s | 2 holds (8 + 4 pickups) + 2 throws, 3.00 s |
| Lentisk 52, branches first, 6 pieces | 1 grab + 1 throw, 0.60 s | 3 holds (2 pickups each) + 3 throws, 2.10 s |
| Lentisk 1, felled whole | 1 grab + 1 throw, 0.60 s | 1 hold, walk and release, 1.40 s |

The drag trial moves the trunk end 3 m on a clear diagonal at the loaded pace in 20 ms steps. The grip draws in from 1 m to 82 cm as the player walks. Obstacles and approach time can make this take longer.

### Decisions

- The director specified gathering on brush and throwing elsewhere. A bare trunk counts as bulk 4. Only a trunk with branches drags. A pulled stump remains a single hand load. A tree may be pulled out of an overlap it starts in.
- I raised the fork centre to 36 cm, leaving at least 30 cm clear below the thickest branch. The guide moves the foot of the trunk. The first trunk hit still shudders and notches. High cuts still leave lower sections standing.
- A hold uses the initial aim point so taking one piece cannot redirect the next ray through the gap. I kept the 1.5 m cluster around that point, bounded by hand reach. Pieces that fit stir and come in nearest first, skipping oversized pieces. One refused piece nudges. Half and full loads give walking factors 0.925 and 0.85. Dragging gives 0.6.
- I used short steps and a chain of circles along the fallen wood, including leafy tips, to check clearance during turns. The player can back up to slacken the pull. Throws use deterministic spread within 2.9 m. Overlapping pieces stack by bulk on earlier pieces and settle again on pickup. Flight is drawn between the order's start and destination. This is a simple layered heap, without rigid-body simulation of individual twigs. Ground obstruction keeps the existing local radius per piece. Stump and soil rules are unchanged.

### Checks, failures and limits

- `npm test` passed 122/122, including 100 seeds for bare height and branch hits, guide selection, trunk blows, pickup order, cooldown and capacity, carried bulk, identity after throwing, speed, snagging on plants, loose stone, outcrop, cradle and house, release and deterministic replay. `npm run test:roads` passed 1/1. The short player cuts the forks first and takes individual pieces. Orders rose from 1,612 to 1,691. Both runs had 117 placements, 6.88 m, 480 coins, cart, summary and exact replay. Both refused 2 of 70 casual offers at the edge. TypeScript and Vite passed.
- In Chrome, `scripts/check-paving.mjs --brush` used pointer lock, keyboard, mouse, a controlled clock and read-only probes at 1280 × 720 and 1024 × 768. The base was targetable from all four sides. Verified the pulsing section, all three aims, release at half load, resuming to full, one refused piece moving without entering the arms, carried mesh IDs, three pairs from the cut-up lentisk, and three eight-stem loads thrown onto one spot. The 24 pieces reached a maximum stacking offset of 56 cm. Dragged a whole lentisk around a shrub and an outcrop, stopped in the gap and released it in place. Both loaded turn checks gave ±89.954° and zero roll. Replayed 598 inputs per size on the production build with `--static --brush`. No console errors. Also passed the separate removal, clearing and labour control routes at both sizes during development.
- Reviewed local sheets `artifacts/stage2/brush10-1280.jpg` and `brush10-1024.jpg`. From top left they show the trunk, two guide phases, half, full, refusal, branches, drag and heap. Full captures including the four sides, before refusal and mid-throw are in `artifacts/stage2/static/`. The pulse and nudge are subtle in stills.
- The old grab tests expected an entire cluster on one click. I updated them for individual pickups. Type checking caught an incomplete house fixture. My first drag route snagged on another plant, so I took a wider approach and kept a deliberate snag at the end. A straight walk over the grip could leave the crown leading indefinitely. A failing test reproduced it and now verifies that the crown turns behind. The first refusal probe mistook the resting mesh offset for motion. It now compares the same pieces before and during the nudge.
- I did not check other browsers or hardware, the hosted page, all possible tangles or a full-length road. Scripted aims and measured times do not establish how easily a new player finds the trunk or whether the extra trips feel worthwhile.
