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
| D56 | 2027-01-01 | Stage 2 shape | "before you can dig anywhere you have to mark and plan your layout and then you can only dig at planned zones"; "Approved" to the planner's proposal of the same day | A contract to join two settlements; the line is laid out with poles and furrows; digging only inside it; one obstacle to route round or through; a fixed fee paid as the road advances; a cart and a summary at the end. Details in the [stage 2 note](stages/2/NOTE.md) are the planner's. |
| D57 | 2027-01-01 | Layout: a ten metre cord and a clear preview | "I should need to place several poles"; poles "immediatly went into placement mode, that should only happen once I place the first pole"; "The UI/UX wasn't clear enough"; "The plants needs to have colliders"; then "Approved" | The forms in [stage 2 fix round 1](stages/2/FIX-1.md) are the planner's, from [play notes 1](stages/2/PLAY-1.md). |
| D58 | 2027-01-01 | Less labour; stones keep their shape | "Making the road is now too labour intensive and takes too long"; ramming "a wider radius and... a bit more forgiving"; spade "a bit more ground per load"; "Give me distance to thrown dirt"; "More tiles per stone, stones should take longer to extract from a node"; stones "physically change shape and popout... they shouldn't do that" | Numbers in [stage 2 fix round 2](stages/2/FIX-2.md) are the planner's. |
| D59 | 2027-01-01 | Things keep their size; weight slows you; splitting and plants after real ones | "Things should stay their size unless altered by the game mechanics"; "add some encumbrance when picking up weighty things, relative to their weight"; tile making and plant removal "more realistic", plants from "specific references... match them physically"; then "Approved" | Forms in [stage 2 fix round 4](stages/2/FIX-4.md) are the planner's, from [play notes 2](stages/2/PLAY-2.md). |
| D60 | 2027-01-02 | The stone stays put; a timber cradle | "The way the stone slides around when you process it looks odd. We can change the shapre of the bench if needed"; then "Do it" | A low timber cradle replaces the cube of D52; slabs peel off the end. [Stage 2 fix round 5](stages/2/FIX-5.md), from [play notes 3](stages/2/PLAY-3.md). |
| D61 | 2027-01-02 | The cradle is raised | "Functionally this works well, I wonder if we should lift it off the ground so it looks a bit less awkward"; then "go ahead" | Knee height on two sleepers, and an iron wedge shown in the seam: the planner's forms, in [stage 2 fix round 6](stages/2/FIX-6.md). No Roman evidence for the support was found; the wedge follows Roman practice. On build 07: "Approved", then chose "Cradle and wedge only"; stage 2 stays open. |
| D62 | 2027-01-02 | Plants show where to cut | "it's hard to understand where I'm meant to hit it and what the hitbox is"; then "Go ahead" | A forgiving sweep, aimed limbs stir, a miss shows leaves only, the blade finds wood near the aim: [stage 2 fix round 7](stages/2/FIX-7.md). On build 08: "Feels way better but takes way too long to remove every plant, let's speed it up": [fix round 8](stages/2/FIX-8.md). Then: "I don't know exactly where I'm meant to cut next and there are a lot of steps"; and "I do like how we did it, I think we just need to do a better job of communicating what to do"; "I don't want to oversimplify it": cutting and steps stay as built, [the addition](stages/2/FIX-8b.md) shows what to do. |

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
