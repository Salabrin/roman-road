# Stage 2, review of fix round 6

2027-01-02. Planner's review of **Stage 2 · 07 · 8db7582** on `stage/2-contract-line` against [fix round 6](FIX-6.md). Built, not accepted.

## Checks rerun by the planner (clean install)

| Check | Result |
|---|---|
| `npm test` | 101 of 101 passed, 20 s |
| `npm run test:roads` | 1 of 1 passed, 67 s |
| Build | Passed |
| Documents | OK; the five protected documents equal `main` |
| Rules boundary | Clean |
| Stamp | Stage 2 · 07 |

The planner has not seen the build running.

## Against the note

| Item | Finding |
|---|---|
| Raised cradle | Top of the baulks at 40 cm on two sleepers 60 × 25 × 25 cm, 32 cm either side of centre, flush with the rail on the side where cross-cut pieces drop. One outline for drawing, placement and collision. |
| Falling slabs | Freshly parted pieces get linear damping 0.76; release is still at zero speed. Builder's extra runs: 222 blocks, 1,098 slabs lifted one at a time, none under the cradle, furthest 49 cm beyond its outline. |
| Wedge | The free hand presents it; the first blow seats it and the crack spreads; the second drives it 7 cm and the hand takes it back. Also on cross-cuts. No new item or input. |

## Notes

- The raised rail can hide a fallen half from one side; upper slabs hide lower ones.
- The damping on parted pieces is a physics value tuned to stop scatter, as the note allowed. Watch whether slabs look as if they fall through something thick.
- Not tested by the builder: slopes, crowded landing areas, every seed.
