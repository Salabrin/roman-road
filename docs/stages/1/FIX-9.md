# Stage 1, fix round 9: every screen shape

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 10** on 2026-12-31 and wrote: "Let's fix responsiveness. If the screen's ratio is under 16:9 the hands are almost off screen". Every check so far used 1280×720 and 1920×1080, which are both 16:9, so this was never seen.

## Change

1. **Hands and tools stay in frame at every shape.** First reproduce it and say what caused it. Then make the hands, the held tool, a carried stone and every tool animation (the dig's three beats, the rammer raised and striking, the pick, the low and ready poses) sit in the same place relative to the edges of the view whatever the window's shape. Nothing held may be cut off by the bottom or side of the view at rest or at any point of an animation.
2. **Shapes to support:** from 4:3 through 16:10 and 16:9 to 21:9, and a narrow window down to 1:1. Below 1:1 the game may show a plain "make the window wider" line from `src/words.ts`; phones stay out of scope (A2).
3. **The rest of the screen too.** The crosshair, the rammer's bar, the job list, the build stamp, the first-tile line and the start screen must stay readable, inside the view and clear of each other at every supported shape, and after the window is resized while playing.
4. **Reach and aim do not change with the shape.** What the player can reach and where a stroke lands depend on the rules and the aim, never on the window. Say how the field of view behaves as the shape changes, and keep what the player sees up and down the same at every shape so the ground at their feet does not disappear.

No tuning changes. The stamp for this round starts at **Stage 1 · 11**.

## Out of scope

Everything the earlier notes list. Touch controls, phones, portrait play, a settings screen, a field-of-view option.

## Checks

The same rows as the note, with these additions:

- Screenshots at 1024×768 (4:3), 1280×800 (16:10), 1280×720 (16:9), 2560×1080 (21:9) and 900×900 (1:1): hands at rest with each of the five tools, a carried stone, the rammer raised with its bar, the mid-point of a dig, and the job list with the first-tile line. Look at each one; say what you saw.
- Resize the window while playing, from 16:9 to 4:3 and back, and confirm nothing is left misplaced.
- From now on the view checks run at 4:3 as well as 16:9.
- Tests and the automated player: confirm unchanged.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
