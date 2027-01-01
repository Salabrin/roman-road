# 2: A contract and a line

For the existing builder conversation. Branch `stage/2-contract-line`, cut from `main` at the stage 1 merge.

## Fun question

Does laying out the line feel like a real choice, and does finishing a road feel like an achievement?

## His words

- 2026-12-31: "there are a bunch of settlement, you get a quest to pave a road between 2 of the settlement, and we add a step to the process where you layout your road before you start making it (let's take inspiration from actual methods the romans used if possible)". He placed this in stage 2 (D39).
- 2027-01-01: "before you can dig anywhere you have to mark and plan your layout and then you can only dig at planned zones".
- 2027-01-01: "Approved" to the planner's proposal of this shape (D56).
- Standing, from stage 1: cues in the world over text; nothing refused without a physical reason the player can see; objects never change shape by magic; "Just have a ton of tools on the player feels bad".

The surveying research is in [play notes 6](../1/PLAY-6.md): a cross-staff for sighting, poles moved until they line up, furrows marking the edges. Nothing about Roman practice is told to the player.

## Today, checked against the code at 6efcd32

- The road is one fixed strip, 36 m by 4.8 m, along one axis (`src/tuning.ts`: `length`, `width`, `verge`, `apron`). `src/rules/bed.ts` and `soil.ts` hold a 7.5 cm height grid for the strip and a thin layer for landed dirt over the verges. Native verge ground cannot be dug; in round 18 you stopped there because landscape and collision are solid outside the bed.
- Paving (`paving.ts`, `joints.ts`, `polygon.ts`) tests slabs against the strip's straight edges and measures "metres paved" as full-width rows along the axis.
- Two outcrops, plants and buried stones are scattered along the strip from the seed (`road.ts`).
- There is no goal, no money and no ending. `scripts/player.ts`, `scripts/stretch.ts` and `tests/roads.test.ts` no longer match the game.

## Scope

### The site

1. Open country about 60 m by 30 m with two small settlements about 40 m apart, each a few simple buildings and a marked gate post where the road must begin and end. Placeholder shapes are fine.
2. **Real ground everywhere on the site.** Any part of it can become road, so soil, digging, ramming, dirt, walking and collision must work anywhere a line can be laid. How you store it is yours to choose; say what you chose and what it costs per frame.
3. On the direct line between the gates stands **a patch of woods** about 10 m deep: dense bushes and woody shrubs, so many stumps. To one side, two outcrops. The rest is grass with scattered plants and buried stones, from the seed.

### The contract

4. At the first gate stands a contract tablet. Looking at it shows, on the tablet itself, where the road goes and the fee. Clicking it accepts. Until then nothing can be planted or dug.
5. The fee is a fixed number of coins for the whole road, whatever its length. Use the plain word "coins".

### Laying out the line

6. A bundle of **poles** lies at the first gate. Poles are carried in the hands like slabs, several at once. They are not a tool on a key.
7. Holding a pole and aiming at the ground shows a taut cord from the last pole to that spot, the two edge lines of the road at 4.8 m apart, and the length of the stretch. Clicking plants the pole. The first pole's stretch starts at the first gate post; a stretch that ends within reach of the second gate post snaps to it and closes the line.
8. Each pair of poles is one straight stretch. The line may bend at a pole, by up to 45 degrees. A stretch is at least 3 m. Limits are shown on the cord itself (it slackens or reddens) before the click, not by a refusal after it.
9. When a stretch is set, **furrows** are cut along both its edges, visible on the ground from standing height. Bends join cleanly, with no gap or overlap in the planned zone.
10. A pole can be pulled out with empty hands and planted again while nothing has been dug in the stretches it holds. After that it stays.
11. **Digging, ramming and paving work only inside the planned zone.** Outside it the ground tools leave marks only, as the verge does today. Cutting plants, lifting stones, mining and walking work anywhere. The furrows are the physical reason, so no message is needed.
12. Work may start on a stretch as soon as it is set, before the whole line is closed.

### Building along a line that bends

13. All stage 1 work behaves the same inside the zone, at any heading. Slabs meet the zone's edges at any angle.
14. **Edges forgive.** A slab may cross a zone edge by up to about 15 cm, so the road's edge is slightly ragged and a slab is not refused for touching the line. This is the stage 1 limit "slabs refused at the road's edge".
15. Progress is measured along the line: a cross-section counts as paved when its whole width is stone or fill. The reading shows metres paved of the line's total.

### Pay and the end

16. Each newly paved metre pays its share of the fee, once. Lifting a slab and laying it again never pays twice. The coins are shown as a small count. They buy nothing yet.
17. When the paved road is continuous from gate to gate, a cart leaves the first settlement and drives the road to the second. Then a summary appears: length of the road, time taken, slabs laid, coins earned. From there the player can start again with a new seed.

### Tests that match the game

18. Replace the broken whole-road scripts with a scripted player that takes the contract, lays out a short two-stretch line with one bend, builds it and reaches the summary. Keep it short enough to run in about a minute as `npm run test:roads`. Delete or repair the scripts that no longer compile.

The stamp for this stage starts at **Stage 2 · 01**.

## Out of scope

A map screen, more than one contract, choosing between contracts, hires, buying anything, slopes, water, bridges, a rubble layer, kerbs, sound, final art, saving. No groma mini-game: sighting is the cord. No ploughing job: furrows appear when the stretch is set. Do not tune stage 1's jobs except where the bend or the edge requires it.

## Checks

- `npm test` and the new `npm run test:roads`.
- Tests: nothing can be dug before the contract is taken or outside the zone, and everything can inside it; a bend over 45 degrees and a stretch under 3 m cannot be planted; a pole moves before digging and not after; the zone has no gap or overlap at a bend; a slab up to the edge tolerance is accepted and beyond it refused; each metre pays once, including after lift and re-lay; the total paid equals the fee; the ending fires once, only when the road is continuous; exact replay holds.
- Real controls at 16:9 and 4:3: take the contract, lay a line round the woods and one through them, pull and replant a pole, do each stage 1 action on a stretch that is not axis-aligned, and reach the summary on a short line (a test seed or flag that puts the gates close together is fine, but say so).
- A casual paving run on a diagonal stretch: offered, laid, refused and why, with edges counted separately.
- After any camera or held-rig change, the 90 degree turn check from LEARNINGS.
- Frame times while digging and while walking the whole site, against build 20.
- Screenshots: the site from each gate; the tablet; the cord and edge preview, legal and not; furrows on grass; a bend; work outside the zone leaving only a mark; a diagonal paved stretch from above; the cart on the road; the summary.

## Assumed by the planner (say if any is wrong)

- Road width stays 4.8 m. With about 40 m between gates this is a long build; the director has said whole-road time is not his concern yet.
- The fee is fixed and paid by progress, not by length, so a longer line does not earn more. Approved in outline on 2027-01-01.
- One obstacle, the woods. Going through costs clearing and stumps; going round costs length.
- Furrows are free. Poles are unlimited in practice (the bundle holds more than any line needs).
- The tablet is the one place where words appear in the world.

## Results

2027-01-01 · Stage 2 · 01 · game commit `a2e1354` on `stage/2-contract-line`, from `16f4656`. The delivery commit adds these results. The stamp suffix comes from Git at build time.

### What the director settled

- Bank the paved length on an open line. On closure or reclosure pay only the increase over the greatest amount already earned, using the current length. Never take coins back. Pulling an interior pole opens its two adjoining stretches until replacement and preserves the others. Reject overlapping stretches and leaving the site in the preview.
- Walk with the poles and use ordinary hand reach. Snap a ground aim within 3.5 m of the far gate to its post. Only the planned side counts towards freeing a buried rock or stump on a furrow.
- The marks-only rule outside the furrows applies to native ground. Thrown soil can still be dug, shifted and packed everywhere.
- The director allowed the short browser ending to replay ordinary orders up to the last slab, then use the controls. No edits to the road state.

### Builder choices

- The site is 28.8 × 60 m with gates 39.6 m apart. The fee is 480 coins, rounded down to whole coins until the full amount is due. Time runs from acceptance to the cart leaving. The slab count includes successful placements, including replacements. Restart advances the seed.
- Accepting selects Hands. A click on the supply takes 12 poles. Switching tools sets spares down in a recoverable bundle. The original supply remains available. The end post doubles as the last pole. The cross-section at a bend is shared by both stretches, along the angle bisector. Width checks use the actual polygons. Joint fill and progress use centimetre samples.
- One 7.5 cm grid covers the whole site plus a margin for throws. Native soil and deposits share indices. Flat untouched grass takes one draw, worked patches use the spline surface with a shared border. Rigid-body support uses flat boxes on untouched areas and heightfields where needed. The extra storage trades memory for local updates.
- Replaced the obsolete whole-road and fixed-strip capture scripts. Added development-only Node types so the player, replay and tests compile with the build. No saving, sound, economy beyond the counter or published link.

### Checks

- `npm test` passed 81/81, including planning, overlap, bend, edge, buried stone, payout, lift and re-lay, and the Stage 1 material tests on an accepted straight line. `npm run build` passed TypeScript and Vite.
- `npm run test:roads` passed in 52 s alongside the browser checks. Seed 42, far gate at 6.85 m, two stretches totalling 6.88 m. The player gave 1,237 orders from a fresh start, laid 117 slabs and earned exactly 480 coins. The cart reached the gate once. Replaying orders and time steps matched the line, bed, deposits, loose bodies, paving, joints and slabs exactly.
- Seed 42 casual diagonal pass on the same short line, before searching for fits. 70 offers, 68 laid, 2 refused for crossing the edge. Of the 30 perimeter offers, 28 laid and 2 were refused. All 40 interior offers laid. The first pass closed just 0.42 m across the entire width. The finishing player searched rotations and cut smaller pieces. These counts describe scripted aims, not a human session.
- Headless Chrome with pointer lock at 1280 × 720 and 1024 × 768 passed both routes. Took the contract, tested the invalid preview, carried poles and closed the direct line through the woods (39.6 m) and the detour (44.3 m), including pulling and replanting. Worked on a diagonal, checking plant cuts, gathering and throwing brush, removing roots, digging, ramming, exposing and tossing a rock, mining, moving the block, splitting, carrying, turning, laying, lifting and cutting a slab. A read-only observer guided keyboard and mouse input. Played the same inputs again on the production build without the observer.
- After tool use the mouse turned ±89.9544° with zero measured roll for billhook, spade, rammer, pick, hammer and hands. Checked pitch, return, walking, aim and prints. Scanned 14 rules files for browser, renderer and unseeded calls and the release assets for observer code. No hits.
- At both sizes replayed the short road to the last piece in the test build, aimed and placed it by mouse, watched the cart and checked the summary and new unsigned contract on seed 43. Only the short gate spacing, replay, starting stance and overhead capture required the test harness. Summary time includes scripted time and is no estimate of human play.
- Inspected local captures under `artifacts/stage2/` in `screens` and `static`. Both gate views, tablet, valid and invalid cord, furrows and bend, outside marks, diagonal paving from above, cart and summary are covered. The bend is clearest in the furrows shot.

### Frame cost

Local headless Chrome, production builds, isolated from the other checks. Frame intervals in milliseconds, median / 95th percentile. Held the spade on the same spot for 360 frames. Walked end to end, measuring moving frames only, about 43 m on the previous site and 60 m on this one (2,191–2,194 and 3,066–3,067 samples respectively).

| Window | Action | Stage 1 · 20 · 846d057 | Stage 2 · 01 · a2e1354 |
| --- | --- | --- | --- |
| 1280 × 720 | Dig | 5.7 / 7.4 | 5.7 / 8.0 |
| 1280 × 720 | Walk | 5.7 / 6.3 | 5.7 / 6.4 |
| 1024 × 768 | Dig | 5.7 / 7.2 | 5.7 / 7.5 |
| 1024 × 768 | Walk | 5.7 / 6.4 | 5.7 / 6.6 |

The median stayed the same. The largest rise at the 95th percentile was 0.6 ms while digging. These intervals include browser scheduling. They do not isolate GPU time.

### Findings and limits

- Early checks caught stale strip assumptions, a stone rocking too long on a bank and a costly deep comparison of the enlarged arrays. Reworked the fixtures for a planned strip, split collision into local supports and used exact Node comparisons for the typed arrays. An early all-tests run took about 7½ minutes. The later suite took 23 s. An early player stalled at a tiny corner on the diagonal. The rolling-disc test still sets the 25 cm limit, with the corner proximity check accounting for diagonal distance.
- Early captures showed a blank tablet until its texture was uploaded. The control run also had to set the block clear of a shrub and cut a bush over a buried stone before the spade could free it. The ending harness originally replayed on restart too. It now runs only on the test seed.
- The large difference between slabs placed and paid length in the casual pass is worth testing by hand. No full-length completion, human feel verdict, reload persistence, phone, other browsers, private hosted iframe or sustained performance on a fully paved site checked. The cart follows the centreline and turns at the poles. The camera follows those turns. The outcrops are budgeted for the direct road plus a margin. No guarantee for arbitrarily long detours.

**Verdict**: not played yet
