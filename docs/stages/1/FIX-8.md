# Stage 1, fix round 8: work across tile edges

For the existing builder conversation. Same branch, `stage/1-one-tile`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN and ROADMAP as they are on `main`.

## Why

The director played **Stage 1 · 09** on 2026-12-31 and wrote: "Seems like you can't affect 2 sections at the same time (i.e. a dig only affects one section or another, same for tampering) let's fix that". This is [D41](../../DECISIONS.md).

## Change

1. **The ground is one surface.** A spade stroke or a rammer blow changes every bit of ground within its reach, whichever tile that ground belongs to. Aimed on or near the line between two tiles, it works both at once, with no seam, step or gap left along the line. The same holds for uncovering buried stones near a line, for the refusals (a plant or stone just across the line still blocks its own patch), for the 92% clean-up, and for the marks on the ground that show where the tool will land.
2. **Look for the same fault elsewhere.** Check the two ends of the road and the two long edges of the strip, and anything else that is decided "per tile" where it should be "per patch of ground". Fix what is the same fault; list anything else you find without fixing it.
3. **What stays per tile:** the six paving places, the readings on the job list, and the job-done flash and sound.

First reproduce it and say what caused it. The stamp for this round starts at **Stage 1 · 10**.

## Out of scope

Everything the earlier notes list. No tuning changes unless the fix forces one; say so if it does.

## Checks

The same rows as the note, with these additions:

- Tests: a dig aimed on a line lowers ground on both tiles by the same amount as the same dig in the middle of a tile; the same for a ram blow and firmness; a green blow too; a plant just across the line blocks only its own footprint; exact replay still holds; the whole road can still be finished from several seeds.
- Automated player: before and after. Its line may improve a little; say why if it moves.
- Screenshots: a dug hollow and a rammed patch that each straddle a line, from above and from standing height.
- Play across one line through the real controls with both tools.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
