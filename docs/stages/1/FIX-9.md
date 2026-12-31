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

2026-12-31, combined with [round 10](FIX-10.md). Framing checkpoint `0c4d80e`, combined code `9afd6ed`. The stamp is **Stage 1 · 11** followed by the short build commit. Built for review, awaiting director play.

### Reproduction and choices

- Captured build 10 before editing. At 1280×720 the hands were already low. At 1024×768 the billhook ran off the right and the hands nearly disappeared. At 900×900 I saw only a blade fragment. The camera kept a vertical field of 1.24 radians while the rig kept fixed sideways offsets in camera space. Narrowing the window removed the horizontal room those offsets needed.
- Kept the vertical field, centre ray, reach and world camera unchanged. The foreground alone maps its horizontal coordinates to the window aspect. Revised grips, handle travel and lowered poses, leaving the arms connected to the bottom edge. This preserves screen position as a fraction of the frame. The models consequently look narrower in square windows and broader on ultrawide screens.
- Round 10 removes the job list and first-job notices in this same build. Checked their replacements, the length reading, opening instruction and road-end line. Controls move below the top corners at narrow widths. The teaching line now dismisses on the first interaction even in a sandboxed frame.

### Evidence

- Before and after the framing-only change, 43/43 rules tests passed and the bot returned the identical line. Round 10's replacement checks and timing are in its results.

  ```
  449 orders sent, 68.65 simulated seconds per tile, 10 tiles finished, 70.47 seconds walking with stone
  ```

- Chrome, `node scripts/check-view.mjs --poses`. Reviewed opening, five resting tools, carried stone, raised rammer with meter and mid-dig at 1280×720, 1024×768, 1280×800, 900×900, 2560×1080 and 1920×1080. On each, both hands, working ends and stone were inside the view. Square showed less of the houses and ultrawide showed both verges. Ground below the aim stayed in place. The ring and bar stayed centred and separate, corners and start text remained readable. Repeated live resizes from 16:9 through 4:3 and back, including during work. No displaced overlay. Sampled projected vertices across the swings, dig, lift, strike and pick with zero hand or tool crossings. Forearms extend off screen by design.
- Captures in `artifacts/fix10/before/`, `screens/` and `static/`. The same input sequence finished 10.8 m in all three static runs. No Chrome errors or warnings. Production build and document checks passed.

### Failures and limits

The first bounds probe counted sleeves leaving the screen. Separated sleeves from held geometry and inspected the images. The right-drag path initially left the teaching line up. Retested dismissal and cutting at 4:3 and 16:9. Did not check every animation instant or resolution, portrait play, mobile, other browsers, or the hosted page.
