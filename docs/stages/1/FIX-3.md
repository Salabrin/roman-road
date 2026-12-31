# Stage 1, fix round 3: conventional controls and honest objects

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first and keep `main`'s `docs/STATUS.md`.

## Why

The director played **Stage 1 · 04** and wrote [play notes 2](PLAY-2.md) on 2026-12-31. The decisions that followed are [D21 to D24](../../DECISIONS.md). The two-click spade was not understood and goes against what players expect; hands and tools came away from the view; reach was far too long; stones snapped to fixed pile spots; and the ground flashed green under the rammer.

The stage's fun question is unchanged: are ten tiles by hand satisfying, and do the four jobs feel different?

## Changes

1. **Spade: hold to dig (D21).** Remove the two-click drive and heave, its window, its marker and its words.
   - While the left button is held with the spade, it digs on its own steady rhythm at the point aimed at: in, lever, throw, again. Each stroke takes a spadeful and throws its dirt to the bank as now.
   - Moving the aim while holding moves where the next stroke lands. The player carves the trench by sweeping.
   - Releasing stops after the current stroke. There is no timing and nothing to fail.
2. **Rammer: one click per blow (D22).** A click raises and drops the rammer once on the aimed spot, with the ground reaction that exists now. A short recovery follows before the next click counts. Holding the button does nothing more than one blow. It should feel heavy and deliberate next to the spade.
3. **Hands and tools stay with the view.** In the director's words, "the hands and spade detach from the first person view, looks really odd". Whatever a tool does, the hands stay on it and both stay anchored to the player's view. The tool may reach toward the ground; it must never be seen leaving the hands or working on its own out in the world.
4. **Reach (D24).** Bring reach down from 6.5 to about arm's length plus the tool, near 2.5, in tuning. The player walks up to the work. When aiming at something too far, the hint says to move closer, as it does now. Check that every part of a tile can still be reached from somewhere the player can stand.
5. **Stones stay where they are put (D23).**
   - A carried stone is put down by clicking the ground: it rests at the point clicked. It can be put down anywhere on open ground that is not inside a trench and not on finished road. Remove the pile pad and its fixed spots.
   - Stones resting on the ground do not overlap each other; nudge a new one aside if needed. No physics.
   - A stone on the ground can be picked up again from where it lies.
   - Stones no longer belong to a tile. Any stone can be set in any empty slot of any tile that is ready for stone. This reverses the "stones stay with their tile" rule of fix round 1.
   - A tile is dug when its ground is deep enough and none of its stones is still in the trench, buried or uncovered.
   - The road as a whole always has exactly as many stones as slots, so it can always be finished.
6. **The green flash.** In the director's words, "when you use the rammer sometimes the ground flashes green even though you haven't actually finished with the section". Find the cause and remove it. Two suspects from reading the code: the whole tile is thrown away and redrawn after an order, which may show the grass beneath for a frame, and firm ground is coloured with green as its strongest channel. Say in the results what it was.

Keep the pace near 45 to 60 seconds per tile, measured with the automated player; walking up to the work will add time, so trim in tuning if needed and record it. The stamp for this round starts at **Stage 1 · 05**.

How it is built:

- The rules still decide every outcome. Orders carry the raw input: where a stroke or blow landed, which stone, and where on the ground it was put down. The rhythm of the held spade and the rammer's recovery are tuning numbers, and the rules refuse a stroke or blow that comes sooner than they allow.
- Stone positions on the ground are rules state and replay exactly.
- Update the hints in the words file for the new actions. Keep them short: the action should need little explaining.

## Out of scope

Everything the earlier notes list, and also:

- Throwing stones, stacking them, physics, weight or stamina.
- Any timing window, combo or streak on any tool.
- Changing the billhook or how a stone is set in a slot.
- A tutorial or first-time prompts beyond the one-line hint.

## Checks

The same rows as the note, with these additions:

- Tests: held digging takes strokes no faster than the rhythm; a second rammer blow inside the recovery is refused; a stone put down stays at that point and can be picked up there; a stone cannot be put down in a trench or on finished road; a stone from one tile can pave another; a tile is not dug while one of its stones lies in its trench; the whole road can still be finished from several seeds.
- Automated player: before and after, with each summary line that moved.
- Screenshots: every tool in use with the hands visibly on it; stones lying where they were put; the hint when out of reach. Capture a short frame sequence of ramming and confirm no frame shows green ground in the bed.
- Play one whole tile through the real controls, walking up to each piece of work.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
