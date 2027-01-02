# Stage 2, fix round 7: plants that show where to cut

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director played **Stage 2 · 07** and wrote:

> For the new vegetation, it's hard to understand where I'm meant to hit it and what the hitbox is, what can we do to remedy this issue?

A blow cuts only the limbs that a 9 cm deep sweep crosses, and leaves hide the limbs. He approved the planner's remedies (D62). Leaves will become denser in later art work, so nothing here may rely on seeing the wood through the leaves.

## Changes

1. **A forgiving sweep.** The billhook cuts every limb within a band about 25 cm deep, and as wide as the swing that is drawn. The drawn blade must pass through what it cuts: widen the drawn arc if needed so the two agree. Values in tuning.
2. **The limbs about to be cut stir.** While the billhook is aimed at a plant within reach, exactly the limbs the next blow would sever move slightly, with their leaves, as a planted pole lifts when aimed. No outline, no colour change, no marker. Nothing stirs when the blow would cut nothing.
3. **A miss shows why.** A blade that passes through leaves only makes those leaves shake and drop a few, and cuts nothing. A blade that meets wood throws chips and jolts the limb. A thick limb that needs a second blow shows the notch from the first.
4. **The blade finds wood near the aim.** Only when the sweep would otherwise cross no limb: if a limb of the aimed plant lies within about 25 cm of the sweep, the sweep shifts onto it, at the height aimed. The stir in item 2 shows the result before the click. Never across to another plant.
5. Holding the button keeps cutting, each blow re-aimed by the same rules.

The stamp for this round starts at **Stage 2 · 08**.

## Out of scope

Plant shapes, sizes, limb counts and surfaces. Everything else.

## Checks

- `npm test` and `npm run test:roads`.
- Tests: the set of limbs reported for the stir equals the set the blow severs, for many aims on each plant kind; a sweep within the band cuts and one outside does not; the shift applies only when nothing else would be cut and only within its distance and the same plant; a leaf-only blow changes nothing; exact replay holds.
- Report, for each plant kind on seed 42 aimed at the middle of the plant from four sides: blows to clear before and after this round, and how many blows cut nothing.
- Real controls at 16:9 and 4:3: clear one of each kind by aiming where it looks natural, without aiming for stems. The 90 degree turn check with the billhook.
- Screenshots: each plant with limbs stirring under the aim; a leaf-only miss; a notched thick limb.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

2027-01-02 · Stage 2 · 08 · Built for review.

### Decisions

The director specified **25 cm total depth**, 12.5 cm either side of aim. I kept the 57 cm width. The sharpened edge traverses that band in 136 ms. The old one-limb limit on lentisk is gone. A direct wood contact, including a notch, prevents assistance. Otherwise the closest eligible wood on the aimed plant can shift the band horizontally by up to 25 cm. The existing low cut at the base of the branches and the trunk-last rule remain.

I used one sweep calculation for preview and impact. A first blow that only notches a thick limb does not predict its removal. The next blow can. The view bends the selected wood and attached leaves, then restores the resting geometry for picking so movement cannot steer the next blow. I removed the whole-plant tint under the billhook. Wood throws chips, jolts and exposes a pale notch where applicable. A leaf-only pass shakes local leaves and sheds up to four per plant. No change to plant generation, standing sizes or leaf density.

### Four-side comparison

I ran `node scripts/clearing.mjs` before changing the rules and again after. Seed 42, the same isolated plants as the control route, fresh copy from each direction, 2 m away. Aim was horizontally centred throughout, first at half the plant's nominal height then low at 13 cm until the standing limbs were gone. This counts cutting only. It excludes gathering, digging and root removal.

Each entry gives **blows / blows severing nothing**. The second number includes useful first notches.

| Plant | Build | South | East | North | West |
|---|---|---|---|---|---|
| Tussock 56 | 07 | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 |
| Tussock 56 | 08 | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 |
| Rockrose 6 | 07 | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 |
| Rockrose 6 | 08 | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 |
| Lentisk 52 | 07 | 11 / 4 | 11 / 5 | 11 / 4 | 11 / 5 |
| Lentisk 52 | 08 | 5 / 1 | 5 / 2 | 5 / 1 | 5 / 2 |

The only blows that left the plant entirely unchanged were one each from east and west on the old lentisk. There were none after. The short road player now aims at the lower centre without looking up stems.

### Checks

- `npm test` passed 104/104 in 23.64 s. Included 120 aims per kind with two consecutive blows per aim, preview versus actual fallen wood, depth and width boundaries, direct contact before assistance, same plant and distance limits, no vertical search, leaf-only state and exact replay.
- `npm run test:roads` passed 1/1 in 71.20 s. The short bent road completed with 1,638 orders, 117 placements, 6.88 m, 480 coins, cart, summary and exact replay. Two of 70 casual offers refused at the edge. TypeScript and Vite passed.
- `scripts/check-paving.mjs --clearing` passed in Chrome at 1280 × 720 and 1024 × 768 with pointer lock, keyboard and mouse, a controlled clock and a read-only observer. I held on the lower centre from the outset, without choosing stems. At both sizes grass took 1 blow, rockrose 2 and lentisk 4. The lentisk's third blow notched the trunk and its fourth severed it. Both ends of the drawn edge were within 5 mm of the planned positions at the start, middle and end of the cutting pass. Billhook turns measured ±89.954° with zero roll and centred aim.
- At both sizes the moving wood and leaf vertices at two preview times matched the predicted sections for all three plants. A grazing aim on the upper lentisk also showed the assisted prediction. A separate leaf-only swing shook leaves alone, dropped four and left the plant and brush unchanged. Replayed 214 steps per size on the uninstrumented production build with `--static --clearing`. Both passed without browser warnings or errors.
- Reviewed local captures in `artifacts/stage2/static/` with width suffixes, including paired `grass-stir-a/b`, `rockrose-stir-a/b`, `lentisk-stir-a/b`, `assisted`, `leaves-before`, `leaves-miss`, `notch-4` and `notch-1`. Local sheets are `artifacts/stage2/clearing08-1280.jpg` and `clearing08-1024.jpg`.

### Failures and limits

Initial tests caught low strikes missing flattened plants and the base of woody plants. I accounted for flattened height and restored the low cut for ground aims. A prior test expected a thick limb to prevent neighbouring thin limbs falling. It now follows that specific branch through both hits. The first build used an out-of-scope reach variable, corrected to use the picked distance. The first browser trial varied aim height on each blow and sometimes passed over the remaining trunk. The final held test kept a low aim and let each repeat find its own contacts.

Movement and falling leaves are subtle in still shots. Aiming above a remaining stub can still miss because assistance stays at the cutting height. I did not test future denser art, every seed or approach, other browsers or hardware, the hosted page or a full-length road. Readability and feel await director review.
