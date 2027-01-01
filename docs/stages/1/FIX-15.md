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

2027-01-01 · Stage 1 · 16 · The build appends the short commit ID. Merged origin/main at 20cfd55 into the stage branch (40cc8fc). The four protected files match that main commit.

### Director's answers

1. The fourth hammer blow flattens the stone in place, keeping the loose 0.62 × 0.68 m footprint. Only laying it gives it the 1.6 × 1.8 m paving footprint.
2. The director withdrew the extra job-list line. Round 10 removed that list. Metres paved remains the only count. The contextual hint from `src/words.ts` appears on the first rough pickup, disappears on set-down or after six seconds, and stays dismissed for the rest of that game.

After the director's answers, reran all 58 quick tests (13.58 s), including checks immediately inside and outside the dressed block's loose footprint and at the laid slab's corner. At 1280×720 and 1024×768, reran the three-stone controls and fallback input checks. Verified the hint text on the first rough pickup, dismissal on set-down, no repeat on the next rough or dressed pickups, and only metres paved after laying. Inspected `artifacts/fix15/hint.jpg`. Build, docs and whitespace checks passed. No rules or bot changes in this follow-up, so the long roads and timings below are from the earlier checks.

### Whole road

Timed `npm run bot`, seed 42, four 9 m passes. Both runs paved 36 m with 2,141 cuts, 264 prints and 60 stones. Orders rose from 2,738 to 2,978. Dressing accounts for 240 hammer orders and 1.30 s spent waiting for support. The release positions changed travel. No retuning of walking, dirt, paving, digging or ramming.

| Simulated seconds | Before | Local run |
|---|---:|---:|
| Clearing | 50.40 | 50.40 |
| Digging | 769.48 | 769.48 |
| Lifting | 116.20 | 116.20 |
| Mining | 75.84 | 75.84 |
| Dressing | 0 | 109.30 |
| Carrying | 257.89 | 251.06 |
| Ramming | 195.46 | 195.46 |
| Laying | 84.00 | 84.00 |
| Walking | 594.83 | 586.56 |
| Total | 2144.10 | 2238.30 |

35:44.10 before, 37:18.30 in the local run. Simulated time increased by 94.20 s.

### Implementation and observations

- Added surface colour variation, seeded flecks, thin branching cracks and soft rims from actual impression distances. No physical relief added to firm earth. In Chrome at 1280×720 and 1024×768 I inspected standing and close views, colour and greyscale, in daylight and beside the shaded lip. The loose clods and hollows remain distinct from the flush packed grain. Close shots use the observer's narrower field of view.
- The pick still yields one stone per three 490 ms swings. Both hands follow the shaft. The last 105 ms of the drive leads to a 65 ms stop. The point targets the picked position. Chips, dust, a local fracture that grows with repeat strikes, a short shudder and a camera jolt mark contact. The body releases just outside the hit face. Its first 155 ms of drawing start at the hit. The bot favours the end of right-hand outcrops to avoid shedding blocks onto the bed.
- Dressing progress belongs to the stone ID. A rough offer gives a dashed outline and a movement in the hands. The first rough carry shows the teaching line. Key 6 sets it down. A supported stone takes four 450 ms hammer swings. Chips and progressively squared facets show the cuts. Only the last blow changes collision height and wakes a supported pile. The local measurements use the existing loose footprint with height reduced from 36 to 18 cm, and the existing 1.6 × 1.8 m size on laying.
- At both sizes the mouse and keyboard run used an order-prepared 3.6 m bed. It mined three stones (23–25), carried them, tried a rough offer and retained it, switched tools to drop each, released after two blows, resumed, lifted and laid all three. Inspected each dressing step and the five-metre comparison. The finished slab has a straight low silhouette. The earlier steps show more change in plan shape than in height.
- Inspected ready, wind-up, contact, breakaway and ten-blow captures. Ten swings yielded three blocks and the first crack toward the next. No clipped held vertices in the sampled poses across 900×900, 1024×768, 1280×800, 1280×720, 1920×1080 and 2560×1080. Sleeves intentionally run out of frame. Also checked the patch, glance, soil, thin bump and fallback scenes. Local evidence under `artifacts/fix15/` includes `ground.jpg`, `ground-other.jpg`, `pick.jpg`, `resize.jpg`, `dressing.jpg`, `dressing-other.jpg`, individual captures under `screens/`, frame samples and run logs. Development screenshots include intermediate HEAD stamps.
- Build passed. `npm test` passed 58/58 in 16.11 s. The new cases include rough refusal, three vs four blows, cooldown, interrupted progress through lifting and dropping, in-hand and airborne refusal, re-laying a lifted paver, stack height and exact replay.
- `npm run test:roads` returned 12 passes and one failure in 502.92 s. With the targeted bot fix and rerun below, all six seeds completed in both orders using 60 distinct dressed stones, and exact replay passed. Did not repeat the other 12 tests after the bot-only detour. The timed bot rerun after that change gave the same split. Docs and diff checks passed.
- Continuous digging in Chrome, 300 real-clock frame intervals per size, soil landing over 18.31 and 18.53 m respectively. At 1280×720 median / p95 / worst were 17.1 / 33.8 / 45.8 ms. At 1024×768 they were 17.2 / 33.8 / 45.7 ms. The measured JS update through render submission took 8 and 7 ms at p95. The earlier 34 ms interval persists. No confirmed cheap fix from these timings. GPU and presentation time were not isolated.
- The two fixed-sweep control runs started from fresh ground. At each size, six offers, six fits, no refusals. Replayed all 4,320 input events at each size on the uninstrumented nested static build and read 3.6 / 36 m. The separate free-placement, six ground refusal causes, valid outline and 36 m finish scenes passed. Played the opening for 67 seconds at 1280×720 with the real-time right-drag fallback, walked, cleared, dug, used the rammer and selected the new tools. No external requests, console errors or audio contexts detected on the passing scripted runs.
- At both sizes the second fresh-start route cleared, dug, lifted, rammed, mined, dressed, laid out of order, lifted and replaced, soiled and cleaned paving, moved the spoil and dropped a paver on tool switch. Both nested static replays of the 8,743 events reached 3.6 / 36 m. Completed-road walking with seven spares and exhausted outcrops over 300 frames gave median / p95 / worst 17.1 / 23.0 / 34.4 ms at 16:9 and 17.1 / 22.9 / 33.8 ms at 4:3. Browser and rules runs overlapped for the walking checks. The digging timings were taken separately.

### Failures and limits

- Before implementation the new tests caught release on the wrong face and the missing hammer action. Initially the bot timed out waiting for a supported stone to sleep. Resting now also accepts a low-speed body with a supporting contact. A first texture upload used a floating-point format for byte data. Specifying unsigned bytes removed the WebGL warnings. Reduced loose-stone highlight strength after it washed out the facets.
- The first ten-blow capture released after starting swing eleven. Moved release into the tenth stop. Some resize shots caught a blank frame before redraw. Let the new size render before taking the shot. A probe also aimed at a block before the final mining stroke had settled. Rechecked after settling. The bump setup initially failed to lift its stone while the final collision height was incomplete. It passed on rerun.
- The scattered run on seed 1 stalled approaching block 28 from the opposite side of the rock. The bot now detours via the inside of the road for far-side blocks that rolled past the walk limit. The specific failed case passed on rerun in 40.93 s.
- No full human playthrough, other browsers, hardware comparison, hosted build or director acceptance. No PR, merge into main or publication.
