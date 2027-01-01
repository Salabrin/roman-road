# Stage 2, review of fix round 3

2027-01-01. Planner's review of **Stage 2 · 04 · 14073fa** on `stage/2-contract-line` against [fix round 3](FIX-3.md). Built, not accepted.

## Checks rerun by the planner (clean install)

| Check | Result |
|---|---|
| `npm test` | 90 of 90 passed, 23 s |
| `npm run test:roads` | Failed once at 95 s, passed on a second run at 85 s |
| Build | Passed |
| Documents | OK; the five protected documents equal `main` |
| Rules boundary | Clean |
| Stamp | Stage 2 · 04 |

The road test has a 90 second limit and ran 42 s on build 02, 71 s on build 03 and 85 to 95 s here on the planner's machine. The planner did not capture the first run's error; the time limit is the likely cause, not proven. The builder reports a pass. The test is slowing each round and should be given room or shortened next round.

The planner has not seen the build running.

## Against the note

| Item | Finding |
|---|---|
| Pull with poles in hand | The rules no longer refuse a pull while poles are held; the pole joins the carried count. An in-reach pole takes priority over the preview. |
| Last pole first | Pulling the last pole moves the cord back. |
| Locked pole | Shakes for 460 ms and stays. |
| Teaching line | "Aim at a pole and click to pull it up", after the second pole until the third. |
| Builder's choices | 18 cm lift, steady hit target, one interior repair at a time. |
