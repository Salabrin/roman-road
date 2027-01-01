# Stage 2, review of fix round 2

2027-01-01. Planner's review of **Stage 2 · 03 · 8577903** on `stage/2-contract-line` against [fix round 2](FIX-2.md). Built, not accepted.

## Checks rerun by the planner (clean install)

| Check | Result |
|---|---|
| `npm test` | 89 of 89 passed, 19 s |
| `npm run test:roads` | 1 of 1 passed, 71 s |
| Build | Passed |
| Documents | OK; the five protected documents equal `main` |
| Rules boundary | Clean |
| Stamp | Stage 2 · 03 |

The planner has not seen the build running.

## Against the note

| Item | Finding |
|---|---|
| Stones keep their shape | Cause found: the soil cut and collider were a box while the drawn rock was a tapered shape rebuilt as soil changed, and release lifted the stone 46 cm. Now one seeded prism for cut, collision and mesh; no lift. |
| Ramming | Print 1.6 m; an ordinary blow fully presses the central 1.32 m; green zone 30% of the bar. Builder: 6 ordinary blows per square metre became 1. |
| Spade | Bite 0.75 × 1.2 m. Builder: 12 strokes per square metre became 8. |
| Throw | 5 m. |
| Stones | Blocks of 4 to 6 slabs, 0.8 to 1.2 m long, six pick blows. Supply on seed 42: 742 slabs in 151 blocks (was 737 in 300). |

## Notes

- Tool time for one square metre of bed fell from 7.56 s to 3.39 s by the builder's script. It excludes walking, aiming and clearing.
- Pick blows per slab are about the same as before (six blows for about five slabs against three for about two and a half). What falls is trips and loads on the mason's block. If mining should feel lighter per slab, that is a further change.
- One ordinary blow now readies most of a square metre. Watch whether the green zone still matters.
- The slab count per metre of road is unchanged.
