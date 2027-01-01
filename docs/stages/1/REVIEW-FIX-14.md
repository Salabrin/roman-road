# Stage 1, review of fix round 14

2027-01-01, by the planner. Branch `stage/1-one-tile` at `da54dc0`, stamp **Stage 1 · 15 · da54dc0**. Against [FIX-14](FIX-14.md) and D49. No verdict: the director has not played this build.

## Rerun by the planner

Clean install on Node 22, matching the builder's report.

| Check | Result |
|---|---|
| `npm test` | 56 of 56 pass, 10 s (was 6.5 min) |
| `npm run test:roads` | 13 of 13 pass, 366 s |
| `npm run bot` | 36 m paved in 2144.10 s (35:44); 2141 cuts, 264 prints |
| `npm run build` | pass, HTML, CSS and JS only |
| Doc check, protected docs equal to main, rules boundary | pass |

## Against the note

| Item | Finding |
|---|---|
| 1 Leftovers finish with a stroke or blow | Built as written: enclosed patches up to 35 cm within 1 m, not across plants, stones or unfinished edges, soil conserved in the throw, own puff. Tested both ways. |
| 2 Paving rule | Unchanged, 8 cm cap kept. |
| 3 Rough loose, flat firm | Built in the drawn surface only; footing and the readiness test are unchanged. The builder checked grey screenshots. The planner has not seen them. |
| 4 Tone | Dark tone removed; firm is the same material 8.5% less bright. |
| 5 Teaching line | "Brown means dig, rough means ram, flat means pave." |
| 6 Test split | Done, no test dropped. |

## The finding that matters

**The clean-up works and paving is not easier yet.** On the builder's measured routes 12 of 24 offers were refused, no better than round 13's 7 of 18. None of the refusals was a crumb. Every one was in the far row and had real unfinished work under the stone: soil still around a buried stone (up to 46 cm), cuts that did not reach the floor (26 to 28 cm), and thrown dirt that landed back on the bed (up to 43 cm). A dense, regular sweep got 6 of 6 at both sizes.

So the player's problem is most likely not the rule and not crumbs. It is that from where they stand they cannot tell the far side is unfinished, and dirt thrown across the bed undoes work. The new rougher look may help with the first. Two leftovers measured 37.5 cm, just over the 35 cm limit; raising the limit is cheap but would not have passed these offers.

## Other points

- The automated player saved 292 cuts and 2:51. The road still takes 35:44 against a v1 aim of 15 to 20 minutes.
- Digging frames got slower: 34 ms at the 95th percentile, 51 ms worst, on the builder's machine. Watch for stutter while digging.
- Nobody has hand-played the whole road. The planner cannot see the build running.

## For the director to judge

1. Can you tell loose from firm by surface alone, and does the firm ground now look like packed earth?
2. When a stone is refused, look at the orange dots: is it the far side, or dirt you threw?
3. Does digging stutter?
