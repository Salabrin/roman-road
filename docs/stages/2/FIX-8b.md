# Stage 2, fix round 8, addition: no hunting, fewer steps

For the existing builder conversation, to be built together with [fix round 8](FIX-8.md) as one build. Where the two differ, this file wins.

## Why

The builder's baseline showed tool time per plant is already one to four seconds, so round 8's half-time target on tool time was the wrong measure; report it and do not chase it. The director then said what is slow:

> I think the main issue is that I don't know exactly where I'm meant to cut next and there are a lot of steps, and the combination makes it so it takes a while

He approved the two changes below (D62). The choice between cutting high and low is given up.

## Changes

1. **The blade finds the next wood.**
   - With the billhook, aiming anywhere on a standing plant within reach targets that plant. Each blow goes by itself to the next standing wood of that plant, at its base, whatever the height or side of the aim. Holding the button clears the plant without re-aiming.
   - Order: thin stems first, nearest the player first; on a lentisk the trunk takes two low blows (notch, fell) and the whole plant falls in one piece, as in round 8 item 3. Cutting single branches first is no longer needed or offered.
   - No blow on a standing plant cuts nothing. The leaf-only miss remains only for a swing that touches no plant's wood target, such as the edge of the leaves of a plant out of reach.
   - No stubs are left: every cut is at the base. Remove the partial-stem state if nothing else needs it.
   - The limbs about to fall stir before each blow, about twice as far as in build 08 (about 9 cm), and the drawn blade travels to where it cuts.
2. **Grass and rockrose need no gathering.**
   - Their cut pieces lie where they fall and do not block digging. A spade stroke there lifts them with the soil and they fly with the thrown load and land with it, as visible pieces.
   - They may still be gathered and thrown by hand, but nothing requires it.
   - Rammed over, they are flattened as now. Say in Results what cut pieces still block (paving, ramming) and keep that unchanged.
3. **Lentisk** stays as round 8 has it: felled whole in two low blows, carried off as one piece, stump pulled at half the soil dug (31% after prying with pick or spade, the director's answer).
4. Drop round 8's rockrose root item; the rockrose has no root step.
5. **Report steps, not only seconds.** For each kind, before and after: the number of separate actions and tool switches from first blow until the ground can be dug and paved.

The stamp stays **Stage 2 · 09**.

## Checks, in addition to round 8's

- Tests: from any aim on a plant, held blows clear it with no blow wasted; the stir set equals what falls; cut grass and rockrose pieces leave with a spade stroke and land with the load; exact replay holds.
- Real controls at 16:9 and 4:3: clear one of each kind by holding the button without moving the aim; dig straight through cut grass and rockrose.
- Screenshots: cut pieces in a thrown load; a lentisk notched and felled.

## Recording

Write results for both files in the Results section of FIX-8.md.
