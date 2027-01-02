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

**Stage 2 · 09** · 2027-01-02 · `stage/2-contract-line` · gameplay commit `0e3b59c`. Covers FIX-8 and [the addition](FIX-8b.md). Merged main through `6b26470` and verified all five protected documents match it.

### Complete removal on seed 42

The direct 39.6 × 4.8 m line contains **57 plant centres** according to the planned zone test. There are 6 tussocks, 21 rockroses and 30 lentisks. Counts exclude plants rooted outside with branches hanging over the furrow.

I ran `node scripts/removal.mjs` on 08 before the rule changes and again on 09. Each trial starts afresh, facing the first on-line specimen of its kind from 1.7 m west. Aim is 13 cm up at the centre. The spade starts 20 cm to the side of a stump. The second lentisk throw disposes of the pulled stump. The stop condition is no remaining root or brush blocking the spot and empty hands. Digging the rest of the bed, ramming and laying are separate work.

Times are simulated action seconds. Entries show counts × seconds per action. A held repeat counts as another blow. Grouping consecutive blows or digs as a single hold gives six action groups for lentisk in both runs, four for grass and three for rockrose. This grouping assumes the player can adjust aim during a hold. Switches include changing to and from hands, starting with the billhook equipped. The script charges a full cycle for each swing or spade stroke and one 300 ms transfer per hand action. There is no allowance for walking, aiming, switching or human reaction.

| Kind and ID | Build | Blows | Grabs | Throws | Spade | Pull | Actions | Switches | Total s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Grass 11 | 08 | 1 × .420 | 1 × .300 | 1 × .300 | 1 × .355 | — | 4 | 2 | 1.375 |
| Grass 11 | 09 | 1 × .300 | 1 × .300 | 1 × .300 | 1 × .355 | — | 4 | 2 | 1.255 |
| Rockrose 0 | 08 | 1 × .420 | 1 × .300 | 1 × .300 | — | — | 3 | 1 | 1.020 |
| Rockrose 0 | 09 | 1 × .300 | 1 × .300 | 1 × .300 | — | — | 3 | 1 | .900 |
| Lentisk 1 | 08 | 4 × .420 | 1 × .300 | 2 × .300 | 2 × .355 | 1 × .300 | 10 | 3 | 3.590 |
| Lentisk 1 | 09 | 2 × .300 | 1 × .300 | 2 × .300 | 1 × .355 | 1 × .300 | 7 | 3 | 2.155 |

**None reached half time.** FIX-8b withdrew that target and kept the actions. Time fell by 8.7% for grass, 11.8% for rockrose and 40.0% for lentisk. The first two already took one blow and one grab. The wider grab made no difference to those counts here. Lentisk dropped from seven fallen pieces to one and from two digs to one. The first stroke freed 56.6% of the ring on both builds.

### Decisions and behaviour

- The director withdrew the proposed rockrose root. Rockrose already clears on cutting and gathering. Grass retains its crown until the first spade stroke. The director set 50% as the base stump threshold, reduced to 31% after prying. I count a spade wedge reaching the planned root ring as prying and kept the pick's existing bonus. Both use the same flag.
- I kept the swing phases in roughly the old proportions, with a 96 ms pass centred on contact at 160 ms. The first low trunk blow notches. The next predicts and drops the remaining branches together around the trunk cut, including their leaves. High cuts still remove individual branches. The grab includes pieces within 1.5 m of the aimed point.
- Fallen brush still blocks all three jobs locally. Digging and ramming skip covered ground, the spade can shift brush and the rammer flattens it. Paving across it refuses with the plant reason. The existing blocking radius is 25.5 cm per bundle.
- Reproduced the green disc on 08 at both sizes. At the same point 20 cm deep, firmness stayed at 1 while the second blow changed the print value from .150 to .764. The shader starts blending grass at .16. Repeat strikes now retain the nearest print edge, as first strikes do. The sample stayed at .150 and earth coloured after the second hit.

### Cues from FIX-8b

- Kept the 25 cm band, reach and existing assistance. A miss on an aimed plant finds the nearest standing limb by distance to its stems, including radius and flattening. It pulses gently at up to 3.6 cm. That guide never becomes a hit. A notch contact gets a short, rapid 1.4 cm shudder. A cut gets the slow 9 cm sway. The preview and impact use the same planned cuts. Picking uses resting geometry.
- Added pale faces and rims at cuts on both halves. Each leaf stays with the section holding its attachment point. Roots flare out at the base. I used small moving clods on the actual undug samples of the planned ring, a rocking stump for a legal pull and a shared upward motion for exactly the pieces that a grab will collect.
- The three lines use the director's wording in `src/words.ts`. Each appears once per play for up to 4.2 seconds and can give way to the next action. A first pass left “Pull it out.” on the next plant. I made the reminders clear when their step ends.

### Checks and limits

- `npm test` passed 111/111 in 23.30 s, including low and high cuts, the 300 ms cooldown, reach boundary, brush obstruction, root thresholds, replay and repeated overlapping print values. The four initial regression cases failed on 08. Tests also cover once-only lines and reset, a nearest guide on a miss, notch-only prediction, and two swings at each of 120 aims per kind. Comparing individual stem IDs caught a high grass cut stirring lower sections that remained standing. Only the parts above that cut now stir. `npm run test:roads` passed 1/1 in 72.87 s with 1,612 orders, 117 placements, 6.88 m, 480 coins, cart, summary and exact replay. Two of 70 casual offers refused at the edge. TypeScript, Vite and the documentation check passed.
- Chrome at 1280 × 720 and 1024 × 768 used pointer lock, keyboard, mouse, a controlled clock and a read-only observer. `scripts/check-paving.mjs --removal` cleared all three in the first surveyed stretch. The script walked to known seed positions, aimed at the base, checked the moving sections, searched the fallen silhouette for the Gather prompt and checked the soil, stump and teaching cues. No stem IDs or state edits drove the cuts. Aiming at ground level took one blow for grass, one for rockrose and two for lentisk. One grab per plant, one stroke for the crown and one beside the stump, then a successful pull. Carrying the whole lentisk, turns measured ±89.954° with zero roll and centred aim. Re-ramming left the bed earth coloured.
- `--clearing` also passed at both sizes, including edge position, assisted aim, leaf-only contact, the notch and movement of the branches and leaves due to fall. A separate high cut took a leafy branch off the lentisk before the two low blows. Replayed both routes with `--static` on the production build, 323 removal inputs and 228 clearing inputs per size. Reviewed the local comparison sheets `artifacts/stage2/removal09-1280.jpg` and `removal09-1024.jpg`. Their top row shows the first and second blows on 08 and the second blow on 09. The middle row shows the whole tree down, in hand and the pried stump. `cues09-1280.jpg` and `cues09-1024.jpg` pair the guide and full stir on the same lentisk, show fresh wood and the thinning crown, and show an armful and the root ring. Full captures are in `artifacts/stage2/static/`. Motion is easier to see live.
- In the first mouse trial the ray hit rockrose at 18 cm and cut nine of twelve stems. Aiming down at the base caught all twelve. A higher aim can still take extra blows. A gate pole hid brush on one approach. I moved the control run to the east side. An initial high aim passed between branches, so the high-cut check now looks for a contact cue. The first production replay checked the tool label before a frame had drawn the final switch. I added a frame before checking it and reran both sizes.
- These are scripted individual removal trials with known positions. They do not establish whether an unaided first-time player will understand the cues. I did not time clearing all 57 together, build a full-length road, test other browsers or hardware, or check the hosted page. Swing feel and readability await director review.
