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

2027-01-01 · Stage 2 · 04 · game commit `ce10fec`. The results commit supplies the final stamp suffix.

### What changed and what I chose

- The aim filter skipped planted poles while surveying, and the rules refused a pull whenever any poles were held. An in-reach pole now takes priority over the preview and the click adds one pole to the carried count. Distant poles still let the ground guide the cord.
- Kept the fixed first gate, the existing lock on either side of a dug stretch and one interior repair at a time. During that repair the two cords keep guiding the replacement. Pulling the last pole instead rolls back to the previous anchor.
- I kept the hit target steady while the drawing moves. A free pole rises 18 cm, its shaft brightens and its flag stirs. A worked pole stays planted and shakes sideways for 460 ms on a refused click. The teaching line appears after the second pole until the third and moves above the aim when the pull prompt is visible.

### Checks

- `npm test` passed 90/90. The new test failed on the original carried pull. It now repeats the same sequence from seed 42 and compares the full line state, including repeated last-pole pulls, the two open stretches in a five-stretch line, repair, and both ends of a worked stretch.
- `npm run test:roads` passed 1/1 with exact replay. The short road matched build 03 at 1,194 orders, 117 placements, 6.88 m and 480 coins. Of 70 casual offers, two were refused at the edge. TypeScript and Vite passed.
- Headless Chrome with pointer lock at 1280 × 720 and 1024 × 768, seed 42. Used keyboard and mouse through `scripts/check-paving.mjs --pull`. Planted three, checked the teaching line, aimed at the third, saw the preview disappear and the flag move, pulled it (9 to 10 in hand), checked the cord anchor and replanted (back to 9). Checked a distant pole, pulled and repaired the middle one, dug, took the bundle back and tried the locked pole. Measured sideways movement with zero lift and a return to upright. Positions, count and both stretches held.
- Production replay of all 157 input and check steps passed at each size. The separate `--survey` run and its production replay also passed at both sizes, including the old empty-hand pull and closing the detour. No browser warnings or errors.
- Reviewed the paired screenshots. The first angle cropped the anchor, so the final run sights back along a diagonal. Local captures are under `artifacts/stage2/screens/` and `artifacts/stage2/static/` with width suffixes on `teach-pull`, `marked`, `rewound`, `repair`, `locked-shake` and `locked-still`.

No outstanding failure in the requested checks. I did not check other browsers, phone sizes, the hosted page or whether a first-time player discovers the action unaided.
