# DECISIONS

What the director decided, in his words, and what the planner only assumed. A proposal that is not listed under "Decided" is not approved. The brief's "Proposed, not yet confirmed" list stays unapproved.

## Decided

| # | Date | Subject | His words | What it means |
|---|---|---|---|---|
| D1 | 2026-12-31 | Setting | "You are a Roman road builder in the times of the Roman Empire." | Brief, "Decided". |
| D2 | 2026-12-31 | The job | "The job is to clear the ground, flatten it out, dig it out, then lay stones (or similar)." | Four jobs. The order was changed by D14. |
| D3 | 2026-12-31 | Roads | "You build roads between settlements." | |
| D4 | 2026-12-31 | After a road | "Completed roads then require maintenance and security." | Decided features; they begin after v1 (see D6). |
| D5 | 2026-12-31 | Hiring | "You start by hand-building the road, then hire people (or animals) to take over those jobs." | |
| D6 | 2026-12-31 | v1 scope | "Keep v1 to the scope in the brief. If something tempting is out of scope, say so and leave it out." | The "v1: the first playable" section of the brief is the scope. |
| D7 | 2026-12-31 | View | "I'm going with F." | F was the first-person 3D board in the view mock (six options: side-on, top-down, side-on with depth, isometric, third-person 3D, first-person 3D). |
| D8 | 2026-12-31 | Engine | "Let's go with the suggested stack" | In reply to the planner's recommendation of Babylon.js inside TypeScript and Vite, played from a web link. This replaces his earlier "Agreed with the suggested" (Phaser), which was given before he chose a 3D view. |
| D35 | 2026-12-31 | Mining | "Let's add a mining mechanic where there are boulder you can mine for stone, and not have every road section give the exact amount of stone you need". Then "Go ahead" to the planner's proposal. | Boulders beside the road are mined with a pick, held to strike, no timing. They shed loose stones and shrink away. A dug tile gives two to five stones. The road always holds a little more stone than it needs. This adds a fifth hand job to v1 (changes D6's scope and D16). |
| D39 | 2026-12-31 | Planning and quests | "there are a bunch of settlement, you get a quest to pave a road between 2 of the settlement, and we add a step to the process where you layout your road before you start making it (let's take inspiration from actual methods the romans used if possible)". Chose "Part of stage 2" on the planner's card. | Stage 2 holds the quest, laying out the line, and pay. Adds route choice and surveying to v1 (changes D6's scope). The form is in [play notes 6](stages/1/PLAY-6.md) and is not yet approved. |
| D51 | 2027-01-01 | Packed irregular paving | "The ratio of 1 stone: 1 tile is bad", "I'm imagining more of a mosaic road than square straight pavers. I want a bit of a placement puzzle with the top layer", "one stone = several smaller tiles", "I don't like that the size of the stone in the hands... is so different from the size of the placed tile", "I want the look to match roman roads", then chose "D. Packed, sand fills joints". Also "Good" to pressing small lumps flat under a laid stone. | A stone splits into several irregular slabs; each goes anywhere at any angle and slides flush; sand fills narrow joints, holes need a small stone ([mock](https://claude.ai/artifact/3hUuywNcJEzT9uUey5jmYW)). Replaces D42's large pavers and D50's dressing form. |
| D52 | 2027-01-01 | A mason's block | "Just have a ton of tools on the player feels bad", then chose "A mason's block, movable" | Tools that change the ground stay in the hands; the hammer lives on a block the player can move, and stone is split there, with no menu. |
| D53 | 2027-01-01 | Level paving, stacks, plants, varied slabs | "The tiles are very shallow compared to the depth of the road", then chose "Thicker now, rubble on roadmap"; "allow the player to pick up multiple tiles (~4?)"; "clearer distinctions between plant types... I want each hit to visibly reduce its size"; "all tiles from the same stone are the same shape, that doesn't feel right" | Shallower bed and thicker slabs bring the road top to ground level; a rubble layer goes on the ROADMAP. Trimming a slab to fit is the planner's proposal, not yet his decision. [Fix round 17](stages/1/FIX-17.md). |
| D54 | 2027-01-01 | Everything reacts; rigid slabs; action feel; real clearing | "we do a lot of 'this thing affects only that thing'... Let's make sure everything deforms and reacts in a more realistic way, while making sure we communicate what's productive and what's not", then chose "Ground shows it, nothing blocked". Also: "a tile deforms if you press it up against other stones, I don't think that should be a thing"; "let's at least get the right action feel with the animations and tools"; "holding LMB should work"; plants, see [play notes 9](stages/1/PLAY-9.md). | Every tool does something real to every material and is never refused; wasted work is read from the ground. Slabs never change shape when laid. The forms in [fix round 18](stages/1/FIX-18.md) are the planner's proposals, which he let go ahead. |
| D55 | 2027-01-01 | Stage 1 accepted | "Approved, what's next", then chose "Stage 1 accepted, go to stage 2" | Accepted at build Stage 1 · 20 · 846d057 and merged into main. Stage 2 follows. |
| D56 | 2027-01-01 | Stage 2 shape | "before you can dig anywhere you have to mark and plan your layout and then you can only dig at planned zones"; "Approved" to the planner's proposal of the same day | A contract to join two settlements; the line is laid out with poles and furrows; digging only inside it; one obstacle to route round or through; a fixed fee paid as the road advances; a cart and a summary at the end. Details in the [stage 2 note](stages/2/NOTE.md) are the planner's. |
| D57 | 2027-01-01 | Layout: a ten metre cord and a clear preview | "I should need to place several poles"; poles "immediatly went into placement mode, that should only happen once I place the first pole"; "The UI/UX wasn't clear enough"; "The plants needs to have colliders"; then "Approved" | The forms in [stage 2 fix round 1](stages/2/FIX-1.md) are the planner's, from [play notes 1](stages/2/PLAY-1.md). |

Rows D9 to D34, D37, D38, D40, D36, D40 to D50 are settled or replaced and are kept in [history](history/DECISIONS-2026-12.md).

## Assumed

Small, reversible choices made by the planner. Say if any is wrong.

| # | Date | Assumption | Why | Revisit |
|---|---|---|---|---|
| A1 | 2026-12-31 | The player sees their own hands and tool, not a body. Hired workers are full figures doing the same jobs. | First-person (D7) cannot show the visible builder of D9. The planner told the director this before D8 and he did not object. | Stage 3, when the first worker appears. |
| A2 | 2026-12-31 | v1 is played with keyboard and mouse in a desktop browser. Phone play is out for v1. | First-person movement and aiming need them. Told to the director with A1. | When a demo is planned. |
| A3 | 2026-12-31 | The hand actions for the four jobs are the ones in the stage 1 note. | Stage 1 exists to test them; they are cheap to change. | Stage 1 verdict. |
| A4 | 2026-12-31 | The play link is a private Claude artifact page that the planner republishes at the same address. | The director did not name a host. It costs nothing and needs no public hosting. | When anyone other than the director needs to play. |
| A5 | 2026-12-31 | Stand-in art is plain coloured boxes and shapes. No AI-made art in any build. | Brief constraints; the disclosure rule is open (D12). | When the director sets the art rule. |
| A6 | 2026-12-31 | "Roman Road" is a working label for the repository only. | No name is chosen (D12). The brief says to avoid "Roads of Rome" and "idle". | When the director names the game. |
| A7 | 2026-12-31 | The stage order is the four stages proposed in the brief. | The director said to keep to the brief's v1. | Each verdict. |
| A8 | 2026-12-31 | Live document size caps are the ones in `scripts/check-docs.mjs`. | The agreement asks for caps and a script but gives no numbers. | If a cap gets in the way. |
| A9 | 2026-12-31 | Stage 1 builder trial. Flat walking bounds extend past the shoulders. The spade fills in 2.5 s with a 70–90% zone and releases on the same tile. Stones can go in any ready trench. | Makes the proposed hand actions playable without collisions or supply management. | Stage 1 verdict. |
| A10 | 2026-12-31 | Use right-drag immediately inside opaque frames and frames known to prohibit pointer lock. | An opaque frame cannot read its sandbox permissions. Chrome reports a forbidden request even if the rejection is caught. | Planner's embedded play check. |
| A11 | 2026-12-31 | "A single pile" of dirt (D28) means one heap for each tile, beside that tile. | One heap for the whole 40-tile road would be out of throwing distance. | Stage 1 verdict. |
| A12 | 2026-12-31 | Stone physics runs inside the rules at a fixed step, using a pure JavaScript library, so where stones rest still replays exactly. | D27 needs real physics; the agreement needs the rules to own the truth, and hired workers will later need to find stones. | If it cannot be made to replay, or costs too much speed. |
| A13 | 2026-12-31 | Sounds are made in code, not from sound files, while the art is stand-in. | D33 brings the first sound; no asset rule is set yet (A5). | When the director sets the art rule. |

## Open, waiting on the director

Listed in [STATUS](STATUS.md). None of them blocks stage 1.
