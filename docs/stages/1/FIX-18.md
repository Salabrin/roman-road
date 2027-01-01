# Stage 1, fix round 18: everything reacts, and the work feels like work

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

This is a large round in four parts. If it helps, push Part A and B first and report, then C and D. Ask before building around anything unclear.

## Why

The director played **Stage 1 · 18**. His words and the research are in [play notes 9](PLAY-9.md); the decision row is [D54](../../DECISIONS.md). In short: tools must stop affecting only "their" layer; slabs must not change shape when laid; every action needs the right feel even with placeholder art; clearing is too easy and too game-like; holding the button must work.

## Part A: every tool does something to every material

The principle: no tool is ever refused and no blow has no effect. What the player did is read from the ground. Remove the in-world refusals that hold a tool low or block a stroke because the ground is "wrong"; keep only out-of-reach.

A stroke that lands across several materials affects each part by its own row.

| | Topsoil | Loose floor or landed dirt | Firm floor | Rough stone or outcrop | Laid slab | Plant or brush |
|---|---|---|---|---|---|---|
| **Spade** | Cuts and throws, as now | Lifts and throws | Cuts it up slowly: the bite is loose again | Rings and skids, a scratch, no cut | Skids off | Scatters brush a little; does not cut plants |
| **Rammer** | Dents and packs it. It stays brown, lower and smoother, and is not road. It digs as before | Firms it, as now | A faint new print | Bounces, the stone shifts or settles | Beds the slab down and levels it with its neighbours | Flattens it to the ground; it still has to be cut or cleared |
| **Pick** | Breaks it into clods: the spade's next stroke there takes more | Churns it | Breaks the surface loose | Mines it, as now | Knocks it loose so it can be lifted | Nothing useful: it tangles, brush shifts |
| **Billhook** | A scrape mark | A scrape mark | A scrape mark | Sparks and a scratch | Sparks and a scratch | Cuts, see Part D |
| **Hands** | — | — | — | Lift | Lift | Gather brush, see Part D |

- Every cell has its own visible and physical response: shape change in the rules where the table says so, and particles, marks and tool behaviour (bounce, skid, bite) in the view.
- Packed topsoil is a real state in the rules: lower, smoother, brown. It never counts as ready for paving.
- "Productive or not" is carried by the three looks the player knows (brown means dig, rough means ram, flat means pave) and by how the blow lands: a productive blow bites or seats; an unproductive one bounces, skids or scrapes.
- Keep it deterministic and in `src/rules/`. Put the table's numbers in tuning.

## Part B: slabs are rigid

1. **Remove trimming.** A slab never changes shape when laid. Slide-flush stays. Cutting on the block stays.
2. **Packing fill.** An enclosed gap up to about 25 cm across fills by itself with small packing stones and sand, drawn as such, plainly different from a slab and from bare earth. Up to 12 cm it is sand alone, as now. Only larger holes need a stone. Numbers in tuning.
3. **Stone looks like stone.** Slabs, rough stones, outcrops and the block get a stony surface: grain, speckle, a few tool marks, chipped edges, and a slightly different tone per stone. Placeholder art is fine; flat grey is not.

## Part C: action feel for every tool

Rules for every swing, from the research:

- The body moves first and the view with it (a lean, a dip, a turn of a few degrees), then the arms, then the tool.
- A wind-up, then the tool accelerates into the blow. No constant-speed arcs.
- On contact: no blending into the impact pose, a short stop of a few frames, a shake scaled to the weight of the blow, and the struck thing reacts fast then settles.
- The tool answers the material: it bites, bounces, skids or sticks, per Part A.
- Consecutive swings differ slightly in path and timing. Nothing loops identically.
- Rules timing (when the effect lands) stays deterministic; variation is in the view only.

Each tool, as it is really used:

- **Pick.** Feet set, raised over the shoulder, the upper hand slides down the haft as it falls, the head's weight does the work. It bounces off rock. Every few blows it wedges and is levered out, and that is when a stone breaks free.
- **Spade.** Three beats: drive the blade in with a push of the body, lever back so the soil breaks, lift and throw. The throw leaves the blade at the end of the third beat.
- **Rammer.** Lifted with both hands to chest height, dropped under its own weight, a small bounce, the knees give. The hold-and-release bar stays.
- **Billhook.** The free hand gathers the stems; the blade slices on the pull, low, near the ground.
- **Hammer at the block.** Short blows from the wrist and forearm, the stone visibly cracking along a line before a slab comes away.
- **Hands.** Lifting a stone or the block shows effort: a bend, a heave, a slower start.

Tools get believable proportions and silhouettes, held in both hands where they would be. Nothing detached or off-screen from 1:1 to 21:9.

## Part D: clearing is real work

1. **Hold to work.** Holding the button keeps cutting, as with every other tool. Check all tools: none needs tapping.
2. **Only the billhook cuts.** Hands no longer remove plants.
3. **Cutting is cutting.** Remove the shrink-per-hit. A cut severs the stems it reaches near the ground. What is cut falls over and lies as brush; what is not cut still stands. Tufts fall to one cut; a bush takes several cuts from different sides; a woody shrub has a thick stem that takes several blows at the same place and then topples.
4. **Brush is in the way.** Cut brush lies where it fell. Hands gather it into an armful (several pieces) and throw it aside. Ground under brush cannot be usefully dug: the spade scatters it. The rammer flattens it into the ground, which then has to be cleaned.
5. **Stumps.** A woody shrub leaves a stump with roots. It is dug round with the spade and pulled out by hand once mostly free, as buried stones are. The pick loosens it faster.
6. No mini-game and no timing. Keep the first tuft quick, so the opening minute is not slow.

The stamp for this round starts at **Stage 1 · 19**.

## Out of scope

A rubble layer, kerbs, camber, sound, new tools, final art. No change to mining yield, the block's controls, slab sizes or the depth of the bed.

## Checks

By the director's instruction ([WORKFLOW](../../WORKFLOW.md)): no whole-road runs.

- `npm test`: one case per cell of the table that changes the rules; a blow across two materials changes both; packed topsoil is never ready; no stroke is refused for the kind of ground; a laid slab keeps its polygon exactly; gaps up to the packing limit fill and larger ones do not; hands cannot cut; brush blocks useful digging and can be gathered and thrown; a stump comes out only when dug round; holding works for every tool; exact replay holds.
- Build, doc check, rules boundary.
- Real controls at 16:9 and 4:3: each basic action, each tool on a material that is not its own, and clearing one of each plant kind start to finish.
- **Casual paving run**, same script and seed as rounds 16 and 17: offers, laid, refused and why, holes left, metres paved, time.
- Screenshots or short frame sequences: each tool at wind-up, contact and recovery; each off-diagonal cell of the table before and after; a blow across topsoil and floor; a packed patch with packing fill beside sand and bare earth; stone surfaces close up; a bush half cut; brush lying; a stump half dug.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

2027-01-01 · **Stage 1 · 19** on `stage/1-one-tile`. Merged main at `d0c82d1`. Rules and tests first in `6d50dc2`, integrated controls, view and checks in `0e830b5`.

### Decisions and limits

- **Director answers.** The spade throws the original loose relief once. Breaking a print and scraping again cannot make more soil. Only outcrops yield stones. A pick chips and jostles a loose stone. Only the clearing setup may change in the comparison script.
- **Verge fallback authorised by the director.** Native verges take marks, with full tool responses on landed soil. Native soil outside the marked bed still cannot be excavated or packed. The tracked spoil area has about 333,000 samples versus 31,265 in the bed. It uses a sparse overlay on solid landscape and collision boxes. Supporting holes underneath would require replacing both surfaces and their supports and substantially extending this round. I stopped at the requested fallback on scope grounds. I did not measure a frame-rate penalty.
- A stroke samples its footprint. Each exposed material receives its own response. Packed brown earth has a separate flag, dents up to 3.8 cm and blocks paving even as a small isolated patch. The pick boosts the next bite by 45%. A firm print takes two full spade bites to break up. Landed soil compresses by up to 14%. Native road depth stays 20 cm.
- Rigid slabs still slide and turn flush. A freshly placed slab stands 4 mm proud, the pick raises it to 23 mm and the rammer seats it at grade. Hands can still lift clean paving directly. Two passes over the existing 1 cm joint grid use the width a disc can pass through, with sand through 12 cm and packing stones in sand through 25 cm. The preview and lay use the same uncut polygon.
- A tuft takes one slice. A bush has three separate groups of stems. A woody trunk takes three blows. A hit on foliage follows that stem to its base. Held work repeats, including a new rammer charge after recovery. One gather collects brush within 88 cm. The next click throws the armful. Roots need 74% of the surrounding depth exposed, or 55% with pick help. A pick alone cannot pull a stump out of untouched soil.
- Tool paths vary visually with the swing number. Contacts and cooldowns stay in the rules. The pick wedges on the yield blow, and the view shows the release as the head levers out. Grain, flecks, marks, bevels, brush falls and the separate arm and tool movements are made in code. No sound.

### Casual paving

Seed 42, `scripts/patch.ts`, identical results at both sizes. Adapted only the untimed clearing to slice, gather, discard, dig round and pull. Checked all 112 lines from digging through the timed trial against `78dd781`. The script issues rules orders with direct aims and estimated travel. Timing starts after bed preparation and includes quarrying, splitting, carrying, offers, retries and cuts.

| Round | Offers | Laid | Refused | Overlap | Edge | Ground | Enclosed holes left | Full-width metres | Time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 103 | 47 | 56 | 43 | 13 | 0 | 32 | 0.01 | 11m 34s |
| 17 | 74 | 55 | 19 | 18 | 1 | 0 | 13 | 1.02 | 11m 12s |
| 18 | 56 | 36 | 20 | 15 | 5 | 0 | 3 | 1.68 | 7m 10s |

**The three metres remain unfinished.** 15 rough stones quarried. The first 34 placements took 389.366 s. Three extra cuts and two more placements brought the total to 430.038 s. One original hole closed and three enclosed openings remained. Bare area including open margins fell from 2.46 to 2.09 m². There are fewer enclosed holes but more exposed area than the 1.45 m² in round 17. The shorter run had fewer holes to try and fewer placements. It does not establish a faster time to completion.

### Verification and failures

- `npm test` passed 75 tests across three files, including material interactions, mixed footprints, deterministic replay, roots and brush, hold behaviour, rigid polygon retention, both joint thresholds and reopening. TypeScript, production build, document and whitespace checks passed. Checked 13 rules files for imports, engine, browser, time and randomness boundaries. No observer or audio construction found in the production bundle.
- Local Chrome at 1280×720 and 1024×768 with pointer lock, mouse, wheel, keys and a controlled clock. `node scripts/check-paving.mjs` with `WIDTH` and `--basic` exercised fresh-start clearing, digging, ramming, mining, lifting, loading, interrupting and resuming hammering, moving the block, turning, laying, lifting and recutting. Also ran the basic route at 720×720 and 1680×720 for framing.
- Controlled scenes at both requested sizes used real controls. `--garden` cleared all three kinds through throwing the brush and stump. An early pull failed as intended. With pick help, 48% exposure held and 92% released. `--materials` exercised four striking tools across six materials and two successive automatic rammer blows across topsoil and loose floor. Also checked `--joint`, `--lumps`, `--yard` and the separate `--patch` rules trial. No console warnings or errors on passing runs.
- Initial failures exposed the odd 25 cm grid boundary, a packed-earth check catching an ordinary loose bump and an obsolete zero-height expectation for rammed topsoil. Reflected the half-cell offsets, tracked packed earth explicitly and checked the dent. A crown intercepted the blade, throwing a stump over brush gathered the old pile, and holding the hammer high lost the target as layers came off. Fixed the stem aim, armful action and tracking of the receding work face. Corrected the mixed fixture to start with loose floor. Rechecked the affected cases.
- Inspected local PNGs under `artifacts/fix18/screens/`. The contact sheets include `strikes.jpg`, `work-wide.jpg`, `work-narrow.jpg`, `mixed.jpg`, `stone.jpg`, `clearing.jpg`, `matrix1280.jpg` and `matrix1024.jpg`. Matrix rows follow the six materials in the brief. Each pair shows before and after, in billhook, spade, rammer and pick order. Captures carry implementation stamps.
- No whole-road run or repair, exhaustive gap or supply proof, other browser, performance benchmark or human feel verdict. The precise round 17 completion replay relied on trimming and is no longer used. Loose stone collisions still approximate rough rock with a box. Brush uses local footprints and animated falls, without rigid-body branch simulation.
