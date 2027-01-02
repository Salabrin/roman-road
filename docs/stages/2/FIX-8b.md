# Stage 2, fix round 8, addition: show what to do, fewer steps

For the existing builder conversation, to be built together with [fix round 8](FIX-8.md) as one build. Where the two differ, this file wins.

## Why

The builder's baseline showed tool time per plant is already one to four seconds, so round 8's half-time target on tool time was the wrong measure; report it and do not chase it. The director then said what is slow:

> I think the main issue is that I don't know exactly where I'm meant to cut next and there are a lot of steps, and the combination makes it so it takes a while

The planner proposed that the blade find the next wood by itself. The director first agreed, then withdrew that:

> Actually, I do like how we did it, I think we just need to do a better job of communicating what to do

So cutting stays as build 08 has it: the player aims, a blow severs the limbs its band crosses, high or low. This addition makes the next thing to do visible, and removes steps that need no decision. Cues are in the world first; words only as a short line the first time.

## Changes

1. **Something always shows what the next blow will do.**
   - The stir before a blow is about twice as large as in build 08 (about 9 cm) and slow enough to notice.
   - When the aimed blow would sever nothing, the nearest standing wood of the aimed plant stirs instead, more gently and in a different rhythm, so the player sees where to move the aim. It becomes the full stir once the aim would cut it.
   - A thick limb that the next blow will only notch shows it: it shudders without swinging free.
2. **What is left is easy to see.**
   - Every cut end is fresh pale wood, clearly lighter than bark, on the standing part and on the fallen piece.
   - Standing stubs and the trunk stay visible through leaves at standing height: leaves on a limb fall with that limb, so a cut plant thins as it is worked.
3. **What comes after cutting shows itself.**
   - With the billhook out and nothing left to cut on a plant, nothing stirs; the stump or crown that remains shows its root flare at the soil.
   - With the spade aimed near a lentisk stump, the soil ring that still holds it is visibly the ground to dig; when the stump can be pulled it rocks slightly under the aim of empty hands.
   - Fallen pieces within reach of empty hands stir together as one armful before the grab.
4. **A short line the first time only**, in `src/words.ts`, each shown once per play: on first aiming the billhook at a plant ("Cut where the wood moves. Low cuts take more."); on the first fallen lentisk ("Carry it off, then dig round the stump."); on the first stump that can be pulled ("Pull it out.").
5. **Grass and rockrose need no gathering.**
   - Their cut pieces lie where they fall and do not block digging. A spade stroke there lifts them with the soil and they fly with the thrown load and land with it, as visible pieces.
   - They may still be gathered and thrown by hand; nothing requires it.
   - Say in Results what cut pieces still block (paving, ramming) and keep that unchanged.
6. **Lentisk** stays as round 8 has it: a low blow at the trunk notches, the second fells the plant above the cut in one piece; single branches can still be cut; stump pulled at half the soil dug (31% after prying with pick or spade, the director's answer).
7. Drop round 8's rockrose root item; the rockrose has no root step.
8. **Report steps, not only seconds.** For each kind, before and after: the number of separate actions and tool switches from first blow until the ground can be dug and paved.

The stamp stays **Stage 2 · 09**.

## Checks, in addition to round 8's

- Tests: for many aims on each kind, either the stir set equals what the blow severs, or a guide limb is reported and the blow severs nothing; a notch-only blow is reported as such; cut grass and rockrose pieces leave with a spade stroke and land with the load; each first-time line shows once; exact replay holds.
- Real controls at 16:9 and 4:3: clear one of each kind following only the cues; dig straight through cut grass and rockrose.
- Screenshots: the guide stir and the full stir on the same plant; pale cut ends; a stump ready to pull; an armful about to be gathered; cut pieces in a thrown load.

## Recording

Write results for both files in the Results section of FIX-8.md.
