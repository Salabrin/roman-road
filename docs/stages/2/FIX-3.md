# Stage 2, fix round 3: pulling poles up

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director played **Stage 2 · 03** and wrote:

> Is there a way to pick up poles you've put down? Doesn't seem like it but it's necessary

There is a way, but it only works with empty hands: the player must first set the poles down. He did not find it.

## Changes

1. **Pull a pole with poles in the hands.** While carrying poles, aiming at a planted pole within reach marks that pole instead of previewing a new stretch, and a click pulls it up into the hands. The rules for what opens and what is locked stay as built.
2. **Show it in the world.** The aimed pole leans or lifts slightly and its flag stirs, so it reads as the thing that will be taken. The words "Pull up pole" may stay as the small prompt.
3. **The last pole first.** Pulling the last planted pole moves the cord back to the one before it, so a wrong stretch is undone with one click and replanted with the next.
4. **A locked pole says why by looking it.** A pole whose stretches are already worked does not lift; it shakes and stays. Keep the existing words.
5. Add one teaching line after the second pole: aim at a pole and click to pull it up.

The stamp for this round starts at **Stage 2 · 04**.

## Out of scope

Everything else.

## Checks

- `npm test` and `npm run test:roads`.
- Tests: with poles in hand an aimed pole is pulled and returns to the hands; pulling the last pole moves the cord back; an interior pole opens only its two stretches; a locked pole is not pulled; exact replay holds.
- Real controls at 16:9 and 4:3: plant three, pull the last, replant; pull an interior one and repair; try a locked one.
- Screenshots: the aimed pole marked, with poles in hand; the cord after pulling the last pole; a locked pole refusing.

## Recording

Write results in a "Results" section at the end of this file. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

To be filled in by the builder.
