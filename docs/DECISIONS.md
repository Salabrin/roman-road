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
| D11 | 2026-12-31 | Workers in v1 | "Agreed" | To: hired locals with stand-in names, no slavery, legion soldiers left until later. |
| D14 | 2026-12-31 | Job order | "Doesn't make sense to me to flatten the ground before digging" and, to the proposed order clear, dig, ram, lay stone: "That's fine, just needs to make logical sense and match the known history" | The order is clear, dig, ram, lay stone. "Level" becomes "ram": compacting the dug bed. Sources in [ROAD-CONSTRUCTION](reference/ROAD-CONSTRUCTION.md). The game's order of work must make sense and match known history. |
| D15 | 2026-12-31 | Irregular work | "make the work a bit less regular (i.e. random placement of plants to remove, ground deformation that isn't node based, etc.)" | Plants are placed irregularly. Digging and ramming shape the ground where the player works, not at fixed spots. |
| D16 | 2026-12-31 | Where stone comes from | Chose "Dig up stones, lay them as found" on the planner's card, after asking whether "you collect the stones - as you're digging, you encounter stones and need to remove them, and then cut them into tiles" | Digging uncovers stones; the player lifts them out and lays them. No cutting job in v1. Cutting stays an open idea for after v1. |
| D18 | 2026-12-31 | The dirt | "I'm also wondering if we want the dirt we're removing to be automatically gone instead of needing to fling it off the side where it piles (because that adds more actions to later automate)". Then "Go ahead" to the planner's recommendation. | The heave throws the dirt aside into a low bank by the road. The bank is only seen; no job ever handles it in v1. |
| D19 | 2026-12-31 | Lifting stones | "I don't like that the stones I'm removing from the ground automatically appear off to the side, we should carry them and drop them off" | The player picks up each uncovered stone, carries it and drops it at the tile's pile. |
| D20 | 2026-12-31 | The rammer | "I want to see the rammer hitting the ground and the ground reacting where it's hit, currently you just move it around in your hand" | The rammer visibly strikes the aimed spot and the ground reacts there. |
| D21 | 2026-12-31 | The spade, again | "it's really not evident what you should be doing when... isn't it usually just hold LMB to dig? I'm wondering if we're going against convention." Then "Agree" to the planner's recommendation. | Hold the left button to dig; the spade works on its own rhythm where you aim. No timing. This replaces D17. Controls follow genre convention unless there is a reason not to. |
| D23 | 2026-12-31 | Putting stones down | "It seems like every stone has a dedicated spot in the pile instead of dropping where you put it, feels odd". Then "Agree". | A stone stays where it is put down, on the ground beside the trench. Stones no longer belong to a tile; any stone can go in any slot. |
| D24 | 2026-12-31 | Reach | "You can interact with thing way too far away from the model." | The player works at about arm's length plus the tool and walks up to the work. |
| D25 | 2026-12-31 | Reach, again | "Reach is a bit too low now" | Reach goes up from 2.5 to about 3.5. |
| D26 | 2026-12-31 | The rammer's input, again | "Let's do a click and hold for the rammer like we had for the spade" | Hold the button and the rammer strikes on its own rhythm where you aim. This replaces D22. |
| D27 | 2026-12-31 | Stones as objects | "Stones need to be physical and stackable, I don't like this node system" | Loose stones are solid objects that fall, rest on each other and can be piled. Laying keeps its six places: he chose "Physical piles, slots for paving" on the planner's card. |
| D28 | 2026-12-31 | The dirt, again | "Let's have the dirt pile in a single pile" | Each tile's dirt goes to one heap, not a bank along both sides. Read by the planner as one heap per tile (A11). |

Rows D9, D10, D12, D13, D17 and D22 are settled or replaced and are kept in [history](history/DECISIONS-2026-12.md).

## Assumed

Small, reversible choices made by the planner or builder. Say if any is wrong.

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
| A11 | 2026-12-31 | "A single pile" of dirt (D28) means one heap for each tile, beside that tile. | One heap for the whole 40-tile road would be out of throwing distance. A9 and A10 are the builder's rows on the stage branch. | Stage 1 verdict. |
| A12 | 2026-12-31 | Stone physics runs inside the rules at a fixed step, using a pure JavaScript library, so where stones rest still replays exactly. | D27 needs real physics; the agreement needs the rules to own the truth, and hired workers will later need to find stones. | If it cannot be made to replay, or costs too much speed. |

## Open, waiting on the director

Listed in [STATUS](STATUS.md). None of them blocks stage 1.
