# Stage 2, review of build 01

2027-01-01, by the planner. Branch `stage/2-contract-line` at `9602dd7`, stamp **Stage 2 · 01 · 9602dd7**. Against the [stage note](NOTE.md) and D56. No verdict: the director has not played this build.

## Rerun by the planner

| Check | Result |
|---|---|
| `npm test` | 81 of 81 pass, 21 s |
| `npm run test:roads` | 1 of 1 passes, 47 s: the scripted player takes the contract, lays a 6.88 m line with a bend, builds it and is paid 480 coins |
| `npm run build` | pass, HTML, CSS and JS only |
| Doc check, protected docs equal to main, rules boundary | pass |

## Against the note

| Item | Finding |
|---|---|
| Site and real ground | 28.8 by 60 m, gates 39.6 m apart. One 7.5 cm grid covers the whole site; untouched grass is one flat draw, worked patches get the detailed surface. Frame times unchanged at the median, at most 0.6 ms worse at the 95th percentile. |
| Contract | Tablet at the first gate, 480 coins, accepted by a click. |
| Laying out | Twelve poles taken from a supply, carried in the hands, planted at hand reach; cord preview with limits shown before the click; overlaps and leaving the site rejected; furrows; pull and replant. Both the 39.6 m line through the woods and a 44.3 m detour were laid through the real controls. |
| Work only in the zone | Native ground outside takes marks only; thrown dirt works anywhere (the director's ruling). |
| Bends and edges | Cross-section at a bend is shared along the bisector. Slabs may cross the edge by the tolerance. |
| Pay and ending | Banked while the line is open, paid on closing, never taken back, exactly the fee in total. Cart and summary fire once. Restart takes a new seed. |
| Tests | Old whole-road scripts replaced by the short scripted road. |

## What to know before playing

- **Paving volume.** The scripted 6.88 m road took 117 slabs, about 17 a metre. The 39.6 m direct line would take near 700. Whole-road time was set aside during stage 1, but this stage asks whether finishing a road feels like an achievement, and that number decides whether anyone finishes.
- **Finishing gaps.** A casual pass laid 68 of 70 slabs and still closed only 0.42 m across the full width. Refusals are no longer the problem (two, both at the edge); leftover gaps too big for fill are. The scripted player closes them by searching rotations and cutting small pieces.
- **Not checked by anyone:** a full-length road, stone supply for long detours (the outcrops are budgeted for the direct line plus a margin), the hosted page, other browsers.
- The planner has not seen the build running.

## For the director to judge

1. Take the contract and lay out a line. Is choosing through or round the woods a real choice?
2. Does planting poles and sighting along the cord feel like surveying?
3. Pave a metre to full width on a diagonal stretch. How hard is it to close the last gaps?
