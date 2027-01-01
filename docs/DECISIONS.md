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
| D36 | 2026-12-31 | Processing stone | "I think the next step for this would be processing stones into tiles" and "add the stone procesing to the roadmap we'll get to it in a bit" | On the ROADMAP, not briefed. Its form is not decided. |
| D39 | 2026-12-31 | Planning and quests | "there are a bunch of settlement, you get a quest to pave a road between 2 of the settlement, and we add a step to the process where you layout your road before you start making it (let's take inspiration from actual methods the romans used if possible)". Chose "Part of stage 2" on the planner's card. | Stage 2 holds the quest, laying out the line, and pay. Adds route choice and surveying to v1 (changes D6's scope). The form is in [play notes 6](stages/1/PLAY-6.md) and is not yet approved. |
| D42 | 2026-12-31 | No tiles | "Let's get rid of this concept of tiles. Just clear space, tamper it, and if it's big enough for a floor tile then allow the player to place it." Then "Sounds good" to the planner's proposal. | The road is one strip with no sections. A paving stone goes anywhere the ground under it is clear, dug, firm and free. No fixed places, no per-tile job list; one reading of length paved. Digging stays. Replaces the "slots for paving" choice and "pay per tile". |
| D43 | 2026-12-31 | Buried stones and plants | "I don't like this idea that you dig cleanly around stones, I want it to behave a bit more physically" and "Let's have plants capture a big of a bigger radius under them". Then "Sounds good". | A buried stone is a real object in the soil: the spade rings off it, it is exposed bit by bit and comes loose when mostly free. Plants protect a bigger patch. |
| D44 | 2026-12-31 | Reading the ground | "The player does need a clear way to understand whether he dug enough to tamper and whether he tampered enough to place". Then "Sounds good" to the planner's proposal. | Colour shows depth: brown topsoil, then a pale hard floor the spade cannot cut. Surface shows firmness: lumpy is loose, flat is firm; firm ground is also a little darker, as packed earth is (D49). A carried stone shows its outline, solid where it fits. |
| D48 | 2026-12-31 | Dirt and ground, after build 13 | "it collects into tall mounds instead of sliding around like real dirt would", "Can't dig dirt that's outside the bounds of the road, want to be able to do that to move it", "Mounds should modify walkable terrain so the player walks on them (or can't walk if there's a big tall pile with no way up)", "Switching tools while hand hold a stone should cause the stone to drop" | Thrown dirt goes where it is aimed and spreads into low, broad mounds. Thrown dirt can be dug wherever it lies. The player walks on the real surface: down into the bed, up over mounds, stopped by what is too steep. Changing tool drops a held stone. Full words in [fix round 13](stages/1/FIX-13.md). |
| D49 | 2027-01-01 | Small patches finish themselves; a realistic firm look | "let's make it so a dig/temper can't leave a patch under a certain size loose and that'll help a lot (paving is still too hard)" and "Rammed ground being darker is very helpful but looks bad... have the dug layer a lot more uneven and then the compact layer a lot more even... a difference in color but it should be realistic not turn colors completely" | A stroke or blow also finishes any small leftover patch beside it. Loose ground is much rougher and firm ground much flatter; the tone differs only as real packed earth does. Changes the dark tone of D48. |
| D50 | 2027-01-01 | Packed earth with texture, a better pick, stone processing now | "The difference between packed and unpacked terrain is way clearer, not a fan of the packed earth look though because it just looks completly flat with no texture", "let's improve the mining animation and pick" and "Let's also include the next improvement in the roadmap, do the fixes and a feature" | Read as: build the ROADMAP's next row, processing stone, in [fix round 15](stages/1/FIX-15.md). Its form, dressing rough stones with a hammer, is the planner's proposal until the director has played it. |

Rows D9 to D34, D37, D38, D40, D41 and D45 to D47 are settled or replaced and are kept in [history](history/DECISIONS-2026-12.md).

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
