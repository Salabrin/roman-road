# Stage 2, fix round 10: a real person's view, and a drag that does not stick

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director looked at a scale sheet of the game's models beside a 1.70 m person and wrote: "Let's scale up or down to match realisim". Asked how far that goes in the game itself, he chose **"View and drawn sizes only"** (D64): the eye, the view angle, where loads are held and how the tools are drawn. Work speed and stone carrying stay as they are. Background: [SCALE](SCALE.md).

Real sizes here are the planner's estimates, not sourced. Numbers go in tuning.

## Changes

1. **Eye height 1.60 m** (was 1.75).
2. **Vertical view angle about 60 degrees** (was 71, `camera.fov = 1.24`). Re-frame the hands and tools so they sit on screen as they do now, from 1:1 to 21:9.
3. **Loads held close.** A carried stone, slabs, quarry block, cradle, pole bundle or armful of brush is drawn with its near face about 0.8 m from the eye (now 1.5 to 2 m) and low, so its top is below the aim point and the ground being aimed at stays visible. A large load may run off the bottom or sides of the screen. Nothing changes size to do this. Pick up and put down still travel visibly between the world and the hold.
4. **The spade is drawn at real size**: about 1.05 m long, blade about 0.2 m wide and 0.3 m long. The bite it takes from the ground does not change.
5. **The rammer is drawn at real size**: about 1.3 m tall, head about 0.3 m across. The print it leaves does not change. If one small head making one wide print looks wrong, let the blow read as a few quick strikes across the print; say what you did.
6. **The contract board is about 1 m wide**, on a post, its middle near eye height. Its text stays readable from 2 m.

## Dragging a felled lentisk

The director played build 10 and wrote:

> Also, when attempting to drag trunks they get stuck a lot without a clear reason

Cause, read from `src/rules/drag.ts`: the whole silhouette, leaves included (about 1.8 m wide), is tested against every plant, loose stone, slab, exposed buried stone, the cradle and buildings, and any new contact stops the player dead. That was the planner's rule in round 9 and it was wrong. Change it so that a drag stops rarely, and always for a reason that can be seen:

7. **Leaves give way.** Only the trunk and the wood of the branches can catch. The leafy parts pass over and through other things; where they brush something, the leaves visibly bend or shake.
8. **Low things are ridden over.** Loose stones, slabs, dug-up stones, stumps, tussock grass and rockrose do not catch a dragged lentisk. Only what stands taller and firm does: a standing lentisk's trunk, an outcrop, the cradle, a building.
9. **It slides round, it does not stop.** When the wood meets one of those, the piece turns or slips sideways along it and the player keeps walking, slowed. The player is held only when the wood is truly wedged between two things.
10. **A catch is shown.** Where the wood is held, it visibly strains at that point: the branch bends against the thing and shudders. No text.

Report how far a lentisk felled in the thickest part of the woods can be dragged towards open ground before it is held, before and after, over a few seeds.

## Does not change

Reach, walking speed, the spade's bite, the rammer's print, the size, weight and carrying of stones, slabs and blocks, plant sizes, the gate and its banner. No rule in `src/rules/` changes except values that depend on eye height, if any; say which.

The stamp for this round starts at **Stage 2 · 11**.

## Checks

- `npm test`, `npm run test:roads`, `npm run build`, `node scripts/check-docs.mjs`.
- Pictures at 4:3, 16:9 and 21:9 of: empty hands, each tool at rest, a carried raw stone, four slabs, the cradle, a full armful. In each, the aim point and the ground under it are visible.
- A test that a dragged lentisk passes over a loose stone and a rockrose, slides round a standing lentisk, and is held only when wedged.
- From standing, every job still reaches the ground it could reach before: dig, ram, cut a lentisk at the trunk base, place a slab against another.

## Report

Before and after for the values changed, the pictures, and anything that now looks wrong because of the narrower view.
