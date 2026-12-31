# Stage 1, fix round 13: dirt that behaves, ground you walk on

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 13** on 2026-12-31 and wrote:

> * Still too hard to place a tile, it's also pretty hard to tell tempered from untempered ground, let's try to improve the difference between the layers and be more forgiving of small isolated spots of dirt
> * It's pretty hard to get the dirt all go out in the direction you're aiming, feels like it splashes all over the place, also the mounds don't collect in a realistic way, let's see if we can improve that. Part of the issue is that it collects into tall mounds instead of sliding around like real dirt would so you get odd peaks that don't look realistic
> * Can't dig dirt that's outside the bounds of the road, want to be able to do that to move it
> * Mounds should modify walkable terrain so the player walks on them (or can't walk if there's a big tall pile with no way up). Feeling this both on and off the road, walking is always on a flat plane with no elevation regardless of ground state
> * The back of the road has an invisible barrier on it that the dirt can't fly past
> * Switching tools while hand hold a stone should cause the stone to drop to the ground

("Tempered" is the director's word for rammed.) The decision row is [D48](../../DECISIONS.md).

## Changes

1. **Paving that is easy to lay.** Two rounds have not made it easy enough, so move the rule a long way and report.
   - **Isolated spots do not count.** Under a stone's footprint, ignore any unready patch that is small and alone: a spot of thrown dirt, a clod-sized bump, a small loose or shallow patch. Start with: any connected unready patch up to about 25 cm across is ignored, any thin layer of thrown dirt up to about 4 cm is ignored everywhere, and the stone is accepted when at least 70 percent of the footprint is ready and nothing is more than about 8 cm off. Laying presses everything under the stone flat and firm and squeezes thin dirt out of the way.
   - **Say why it failed before.** From the rules, measure what the typical refusals in real-control play actually were (which condition, how much of the footprint) and report it, so the numbers are set from evidence.
   - **The outline stays honest** and shows only what really blocks.
2. **Rammed ground must be unmistakable.** At present loose and firm ground differ mainly in roughness, and the director cannot tell them apart.
   - Give firm ground its own tone, clearly darker than the loose pale floor, as well as its flat tight surface. The edge between firm and loose is crisp enough to follow with the eye from standing height.
   - Keep the other looks distinct from it: brown topsoil and thrown dirt (dig), pale lumpy floor (ram), dark flat firm ground (pave). Check them side by side in daylight shading and in the shade of a trench wall.
   - The rule the player learns becomes: brown means dig, pale and lumpy means ram, dark and flat means pave. Update the teaching line in `src/words.ts`.
3. **Dirt goes where it is aimed.**
   - A stroke's dirt leaves as one tight group that lands together at one predictable spot along the line the player faces. Cut the sideways scatter to a few centimetres and the spread in distance likewise. The same stance and aim give the same landing spot every time.
   - Keep the carry from the player's own movement small enough that it does not surprise.
   - Say what distance you settled on; it may be shorter than the present 2.65 to 3.05 m if that reads better.
4. **Dirt spreads like dirt.** No peaks.
   - Thrown dirt is loose and cannot stand steeply. Give it its own low resting slope, near 35 degrees, separate from the steeper slopes that cut faces in undisturbed soil may hold. Dirt landing on a mound runs down its sides, so repeated throws build a low, broad, rounded mound that widens as it grows.
   - Settle enough each step that a peak never survives to be seen, without stutter.
   - Dirt runs downhill into the dug bed if a mound's foot reaches the edge, as real spoil would.
   - Soil is still conserved.
5. **Thrown dirt can be dug anywhere.** The spade digs thrown loose dirt wherever it lies, on the verges as well as the road, and throws it on as usual. The original ground of the verges still cannot be dug. This replaces the narrow rule that only dirt directly over a stone could be cleared there.
6. **No barrier at the road's ends, or anywhere.** Dirt thrown past either end of the road, or past the present 3.6 m line on the verges, must fly on and land. Extend what the rules track well beyond anywhere the player can stand and throw, on all four sides, at whatever resolution is cheap. Nothing in flight may stop at an invisible line.
7. **The player walks on the real surface.**
   - The player's feet follow the ground as the rules have it: down into the dug bed, up onto paving, up and over mounds, across loose stones' dirt. The view height moves smoothly, not in steps.
   - A slope too steep, or a rise too high for a step, stops the player, who must go round or dig a way. Set both limits so that climbing out of the dug bed anywhere and walking over low mounds is easy, and only a properly tall bank blocks. Say the numbers.
   - The player must never be trapped: if dirt lands on or around them, they rise with it or can always step out.
   - Reach and aim are measured from where the eyes now are, so standing in the bed and standing on a mound feel different.
   - Loose stones and outcrops behave as before.
   - The automated player walks the same surface.
8. **Changing tool drops a held stone.** If a stone is in the hands when another tool is chosen, the stone is set down at the feet, as a gentle put-down and not a toss, and the tool comes up.

Pace: report the automated player's whole-road time and the split by job. Tighter throws and walking on real ground may each move it; do not tune it back this round. The stamp for this round starts at **Stage 1 · 14**.

## Out of scope

Everything the earlier notes list, and also:

- Jumping, crouching, falling damage, stamina.
- Digging the verges' own ground, or anything that widens the road.
- Sound. It stays off.

## Checks

The same rows as the notes so far, with these additions:

- Tests: a stone is accepted over one isolated spot of dirt and over a thin dirt film, and refused over a large unready area; the same stance and aim give the same landing spot within a few centimetres; ten throws to one spot end in a mound with no slope above the loose limit and a height well under its width; dirt runs into the bed from a mound at its edge; soil is conserved through all of it; thrown dirt on a verge can be dug and thrown again while the verge's own ground cannot; dirt thrown past each end and each side lands and stays; the player's height follows the bed, paving and a mound; a tall steep bank blocks and a low mound does not; the player cannot be trapped by landing dirt; changing tool sets the stone down within a step of the feet; exact replay still holds; the road can be finished from six seeds.
- Automated player: before and after, split by job.
- Screenshots at 16:9 and 4:3: the three looks side by side from standing height and from above, in light and in trench shade; the boundary between firm and loose; a stone accepted over a dirt spot, before and after; a mound after ten and after thirty throws, from the side; dirt landed beyond each end of the road; the view from standing in the bed, on paving and on a mound.
- Play through the real controls: dig and ram a three metre stretch, throwing all dirt to one verge, pave it, walk the bed and the mound, then move the mound a further two metres with the spade.
- Speed while digging continuously with dirt landing and settling. Report median, slow end and worst frame.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

2027-01-01 · `stage/1-one-tile` · **Stage 1 · 14** plus the build's short commit. Merged origin/main ce57248 in bb44508. Implementation through d17488f. STATUS, DECISIONS, DESIGN and ROADMAP match main. LEARNINGS unchanged.

### What actually stopped paving

Before changing the rules, measured the snapped footprint on each click in local Chrome on build 13. Started fresh, dug 3.6 m from left to right, lifted, rammed, mined and offered six stones per run. The observer read the samples under the aim and the stone still in hand after the click. These were scripted mouse and keyboard runs with deliberately different amounts of cleanup, not recordings of the director.

- **7 of 18 offers refused.** Every refusal exceeded 5 cm. Only two also fell below 85% ready. Five reported shallow and two loose. Three would clear the new limits on those same samples. The other four had heights over 8 cm.
- At 1280×720 with 155 trace strokes budgeted and a full ramming sweep, three shallow refusals. Unready samples were 34/550 (6.2%), 23/525 (4.4%) and 101/550 (18.4%). Respective maximum errors were 14.18, 17.87 and 39.10 cm. Thrown dirt was present on 0, 5 and 99 samples.
- At 1024×768 with 185 budgeted and a full sweep, all six fitted. One had 68/550 loose samples (12.4%) and a 4.07 cm maximum.
- At 1280×720 with 175 budgeted and two blows omitted, two loose refusals at 88/550 (16.0%, 6.62 cm) and 45/525 (8.6%, 7.21 cm), plus two shallow at 4/525 (0.8%, 7.25 cm) and 77/550 (14%, 28.78 cm). The last included 75 dirt samples. Local captures and measurements are in `artifacts/fix13/` (baseline and gaps logs).

### Decisions and changes

- **Director clarification** — the 8 cm cap wins even for a single isolated spot. Check both underlying depth plus dirt and actual relief plus dirt. Ignore films up to 4 cm on otherwise ready ground. Group the remaining defects including diagonal connections, ignoring groups spanning at most 25 cm on both axes including one sample width. Require 70% ready. A refusal marks only failing ground samples, with up to 64 orange dots. The solid and dashed contours use the actual placement rule. Press the bed flat and firm, distributing displaced dirt just outside the stone.
- Firm floor has a dark grey-brown tone, a tight surface and a short transition to loose pale ground. Brown topsoil and fresh spoil remain distinct. Added local shading from the sunward lip, with interpolated samples, and updated the teaching line.
- Land **3 m from the cut**, four clods offset ±1.8 cm along and across the aim, all at 510 ms. Add 45 ms of movement (15.3 cm at normal speed). Deposit together at the centre, separating impacts only if intercepted. Roots, rocks and visible buildings can stop a throw. Extended tracking at 7.5 cm pitch to x ±14.4 m and z −14.4 to 50.4 m. No flight clamp. Spade skims loose cover anywhere, preserving native verge ground.
- Spread a load from a 78 cm radius, widening by 80% of existing thickness and favouring hollows under a rounded cap. Up to eight local passes per 10 ms step at 35°, independent of cut faces. Wake adjacent banks on cuts. Update the changed surface strips with a border for smooth shading.
- Feet interpolate the actual surface including dirt on stones. Limit a short rise to 55 cm over 18 cm, and sustained ascent to 36° over 1 m, allowing the step up from the bed separately. Descending is free. Check for a route out around the feet before blocking a climb in an enclosed pocket. Ease eye height over 92 ms and aim from the moving camera. The runner uses the same walking step and ground height, turning around obstructions. Switching away from hands releases the stone over the feet with 2.5 cm clearance and no launch velocity.

### Pace

`npm run bot`, seed 42, four 9 m stretches. All 60 stones placed first try. Even before the runner's last individual ramming touch-ups, both rules accepted 60/60 on its carefully cleared ground. No extra first-time fits on that route. Time rose from **31:10.40 to 38:35.31**. No pace compensation. Orders went from 2,417 to 3,030, cuts from 1,820 to 2,433 and green blows stayed at 264. Extra cleanup and the travel between cuts dominate. Carrying includes loaded travel and storing finds behind the start. Walking is empty-handed.

| Simulated seconds | Build 13 | Build 14 |
|---|---:|---:|
| Clearing | 50.40 | 50.40 |
| Digging | 655.52 | 873.14 |
| Lifting | 116.20 | 116.20 |
| Mining | 75.84 | 75.84 |
| Carrying | 260.44 | 257.58 |
| Ramming | 195.46 | 195.46 |
| Laying | 84.00 | 84.00 |
| Walking | 432.53 | 662.69 |
| Total | 1870.40 | 2315.31 |

### Checks

- **64 distinct tests passed across targeted Vitest runs**. All six seeds (0, 1, 13, 42, 123456789, 4294967295) finished in order and scattered, including a lift and replacement. Ran these 12 in three groups, the other 52 separately with a focused rerun of the bank toe check. Includes exact replay across irregular frame batches, burial, stack support, readiness, isolated spots and film displacement, throwing past all four sides, rethrowing without cutting the verge, slope, downhill spill, conservation, height, step, grade, escape and put-down.
- Measured equal 0.10 m³ loads through the rules' launch and settle functions on open ground. Ten made a 2.55 m wide, 0.628 m high bank. Thirty made one 3.30 m wide and 1.019 m high. Volumes were 1 and 3 m³ to floating-point precision. Maximum adjacent surface angle about 35.005° in both, within the 0.01 mm relaxation tolerance. Used those controlled loads for the side and end screenshots. Actual spade loads vary.
- Chrome **1280×720 and 1024×768**, local, real mouse and keyboard events under a controlled clock. Cleared, dug and rammed 3.6 m, working across toward the right verge. Lifted one find, mined five, laid six out of order, lifted and replaced, walked the bed, paving and mound. Threw onto paving, cleaned it, then spaded the bank along the same verge. The settled centre of mass of right-verge soil moved from z 1.848 to 3.855 m at both sizes. Lifted a slab, switched to spade, verified release within half a metre and replaced it. Replayed **9,632 events per size** on the ordinary nested static build, ending at 3.6 / 36 m. Also played 62 s in real time at 1280×720 using right-drag, including walking, digging, ramming and working the verge.
- Inspected the three looks from standing and above in light and trench shade, firm boundary, solid preview over a brown dirt spot and pressed result (7.59 mm maximum under the preview to zero), ten and thirty loads, both ends and the three standing views. Checked six refusal causes, valid placement, free placement, glance poses, finish, drag fallback and projected tool bounds through six window shapes. No held-part clipping detected. Local evidence in `artifacts/fix13/screens/`, `static/`, `live/`, `soil.jpg` and `walk.jpg`. Captures made during development carry the then-current HEAD stamp.
- Frame intervals in ms from 300 real-clock frames per run. Held spade while walking 17.2–18.1 m with dirt landing and settling. Also walked the finished road with seven spare stones and both outcrops exhausted.

| Window | Action | Median | p95 | Worst |
|---|---|---:|---:|---:|
| 1280×720 | Dig | 17.2 | 22.9 | 40.0 |
| 1024×768 | Dig | 17.1 | 23.4 | 40.5 |
| 1280×720 | Walk | 17.1 | 22.8 | 23.1 |
| 1024×768 | Walk | 17.1 | 23.0 | 34.3 |

- First digging runs alongside other checks peaked at 51.5 and 45.7 ms. The table uses digging reruns after static replays finished. Occasional long frames remain. Build, docs and whitespace checks passed. Static files are HTML, CSS and JS only. No console errors, warnings, audio context, external requests or WebAssembly requests in passing control runs.

### Failures and limits

- A slope limit alone still made a pointed crest. Changed the loading profile and checked the side views again. One version made a stone slide off or take longer than four seconds to sleep. Grouped the impacts and broadened the initial spread, then verified the sleeping stone still had soil beneath it. The old burial fixture left a visible edge, so added enough loads to test complete burial. Corrected a slope probe that compared a sample with itself, then checked surface heights over differing foundations. The toe test initially expected refill at the centre of the cut. The adjacent emptied sample refilled by about 7.9 cm instead. Checked it and the conserved volume.
- Early straight approaches stalled on banks. Separated stepping out of the trench from sustained grade and let the runner turn. Slow whole-road and replay tests exceeded their prior wall-clock timeouts. Allowed 90 s per full road and 30 s for the paired replay, retaining the outcome checks. Early browser fixtures dropped a pre-held stone on selecting hands or timed out preparing the completed road. Restricted automatic release to leaving hands and extended navigation time. The single-verge route exceeded the original 400 cleanup attempts. Increased the script budget and still required zero remaining traces. A first move counted soil in flight and settled 1.98 m away. Now wait for settling before ending the move.
- The grid approximates stone tops and the escape search is local. Tested a closed pocket, a steep wall, a sustained grade and actual deposits, not every possible enclosure. A held stone can obscure the near outline and a highlighted slab is bright. The runner deliberately removes even tiny traces. Its time is not a human completion estimate. Did not hand-play 36 m, try another browser, GPU or machine, or test a hosted build. No publication or PR. Director review of placement forgiveness, tone, throws and walking feel is pending.
