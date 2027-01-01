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

To be filled in by the builder.
