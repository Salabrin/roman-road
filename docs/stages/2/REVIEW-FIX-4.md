# Stage 2, review of fix round 4

2027-01-01. Planner's review of **Stage 2 · 05 · 121fed0** on `stage/2-contract-line` against [fix round 4](FIX-4.md). Built, not accepted.

## Checks rerun by the planner (clean install)

| Check | Result |
|---|---|
| `npm test` | 97 of 97 passed, 31 s |
| `npm run test:roads` | 1 of 1 passed, 131 s (limit now 300 s) |
| Build | Passed |
| Documents | OK; the five protected documents equal `main` |
| Rules boundary | Clean |
| Stamp | Stage 2 · 05 |

The planner has not seen the build running. The road test took 131 s here against the builder's 79 s; it keeps growing.

## Against the note

| Item | Finding |
|---|---|
| Lag | Measured first. Causes: the joint rebuild (about 17 ms), a ground mesh rebuild (about 5 ms) and frame-loop redraws (about 27 ms). After: worst frame 17.4 ms at 16:9 and 16.5 ms at 4:3 (was 82.5 and 72.0), on the builder's machine. Joints and pay match build 04 exactly by test. |
| Splitting | One crack per seam, two blows per slab, slab starts slightly inclined with no launch speed and falls. The block is fed to the lip automatically, to alternating positions (director's answer). |
| Plants | Tussock, rockrose, lentisk from seeded limbs; fallen pieces keep their geometry. On seed 42, high then low: 2 blows for grass, 3 for rockrose, 11 for lentisk. Lower stems stay after a high cut; a grass crown leaves with the spade stroke (director's answers). |
| Picking up | The dug stone was already one size (0.60 × 0.60 × 0.56 m in every state). The jump was the snap toward the eye; now 300 ms of travel and a lower carry. |
| Encumbrance | Factors as written: 0.9 dug stone; 0.85 to 0.55 for one to four slabs; 0.5 quarry block; 0.4 mason's block. |
| Road test | Limit raised to 300 s. Not shortened. |

## Notes

- Whether the feed to the lip shows the hand pushing was the planner's suggestion to the director; the results say "automatic feeding" and do not mention a hand. Ask him how it reads.
- Eleven blows for a lentisk is a large rise in clearing work on the wooded direct line.
- The frame times are from a headless browser on one machine and the builder did not test rapid clicks without an aim pause.
- Fallen pieces overlap one another.
