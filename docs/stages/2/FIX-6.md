# Stage 2, fix round 6: the cradle raised, and a wedge

For the existing builder conversation. Same branch, `stage/2-contract-line`. Merge `main` into it first; keep `main`'s STATUS, DECISIONS, DESIGN, ROADMAP and LEARNINGS as they are on `main`.

## Why

The director played **Stage 2 · 06** and wrote:

> Functionally this works well, I wonder if we should lift it off the ground so it looks a bit less awkward though? Do you have references for what this type of thing would've really looked like back in roman days?

The planner found Roman evidence for splitting with a line of wedges set in cut holes, wooden ones soaked or iron ones hammered ([Art of Making in Antiquity](https://artofmaking.ac.uk/content/essays/2-stoneworking-tools-and-toolmarks-w-wootton-b-russell-p-rockwell/)), and none for what the stone rested on. The director approved raising the cradle (D61). Nothing in this round is shown to players as a historical claim.

## Changes

1. **Raise the cradle to about knee height.**
   - The two baulks rest on two short cross sleepers, so the top of the baulks is about 40 cm above the ground. Sleepers about 0.6 m long and 25 cm square, set in from the ends. The ties stay.
   - It is still one thing: carried, set down and refused on uneven ground as now, at the same speed factor. Drawing, placement and collision share one outline, including the sleepers.
   - Everything from round 5 holds: the block lies along it and does not move, slabs peel off the end, the last piece stays until lifted, cross-cuts drop the overhanging piece.
2. **Slabs now fall 40 cm.** They must still come to rest, stay liftable one at a time, and not end under the cradle where they cannot be reached or wedged between the sleepers. A looser heap than the shingled row is acceptable. If slabs bounce or scatter more than about a metre, damp the landing by physics values, not by placing them.
3. **A wedge in the seam.**
   - The first blow sets an iron wedge into the top of the seam and the crack opens from it. The second blow drives the wedge down and the slab parts. The wedge then returns to the hand with the hammer; it is not a new item or tool.
   - The same for a cross-cut.
   - The hammer strikes the wedge, not the stone.
4. Plain timber and iron colours, materials easy to swap.

The stamp for this round starts at **Stage 2 · 07**.

## Out of scope

Everything else.

## Checks

- `npm test` and `npm run test:roads`.
- Tests: round 5's tests still hold at the new height; every slab of a six-slab block comes to rest within a stated distance and can be lifted; none rests under the cradle; exact replay holds.
- Real controls at 16:9 and 4:3: carry and place the raised cradle, split a six-slab block and a dug stone, lift every slab, cut one across. The 90 degree turn check while carrying the cradle.
- Screenshots: the raised cradle empty and loaded, from standing height; the wedge set; the wedge driven and the slab parting; the slabs at rest.

## Recording

Write results in a "Results" section at the end of this file, with your own decisions, what failed and what you did not check. Do not edit DECISIONS, STATUS, DESIGN, ROADMAP or LEARNINGS.

## Results

2027-01-02 · Stage 2 · 07 · Built for review.

### Decisions

- Two 60 × 25 × 25 cm sleepers support the existing 15 cm baulks and flush ties. The top is 40 cm above ground. I set the sleepers 32 cm either side of centre and made their ends flush with the rail on the cross-cut drop side. Placement, drawing and collision use the same timber dimensions. Carrying still gives 0.4 walking speed.
- I used 0.76 linear damping on freshly separated pieces. The lever and zero-speed release are unchanged. Gravity and collisions determine the landing. The heel stays standing without a final blow.
- I used the existing crack to tell whether the wedge is seated. The free hand presents it, the first hit sets it and the crack spreads from the seam. The second drives it 7 cm deeper and the hand retrieves it as the hammer rises. This also works across a slab. No new item, input or order. I reduced chips at the seam to keep the wedge visible.

### Checks

- `npm test` passed 101/101 in 22.89 s. Includes the raised footprint and support, fixed heel, successive cracks, zero launch speed, settlement, individual lifts, last piece, cross-cut support, volume and exact replay. The new bound is under 1 m horizontally from a slab centre to the cradle's enclosing rectangle. No centre inside it may settle below the baulks.
- Extra local rules checks on level ground with seeds 42, 13 and 123 split 222 quarry blocks and lifted 1,098 slabs one at a time, removing each after setting it aside. I checked after settlement and between lifts. None stayed awake or ended underneath. Maximum centre distance beyond the rectangle was 0.4882 m rounded up. All 199 legal seed 42 cross-cuts tested left one half supported and one down.
- `npm run test:roads` passed 1/1 in 70.16 s, including exact replay. The short bent contract took 1,696 orders, 117 placements, 6.88 m and paid 480 coins once. Two of 70 casual offers refused at the edge. The cart and summary completed. TypeScript and Vite passed.
- Fresh seed 42, Chrome pointer lock, mouse and keyboard with a controlled clock and read-only observer via `scripts/check-paving.mjs --labour` at 1280 × 720 and 1024 × 768. Carried and placed the cradle, turned ±89.954° with zero roll and checked centred aim. Split six and four quarry slabs and three dug slabs in ten, six and four blows respectively. Lifted all 13 individually. Rotated a slab, made a cross-cut and picked up both halves. The hammer face centre came within 5 mm of the wedge cap at all 22 sampled impacts per size. The remaining block's transform stayed fixed.
- Replayed 1,340 steps per size with `--static --labour` on the production build without instrumentation. Both passed with no browser warnings or errors. Reviewed standing-height images under `artifacts/stage2/static/` with width suffixes, including `cradle`, `six-whole`, `six-seat`, `six-hit`, `six-crack`, `six-drive`, `six-part`, `six-row`, `six-last`, `dug-row` and `across-crack/drive/down`. Local sheets are `artifacts/stage2/cradle07-1280.jpg`, `cradle07-1024.jpg` and the corresponding `cross07` sheets.

### Failures and limits

Centred sleepers caught offcuts and an early block threw a piece 1.28 m beyond the end. The flush edge and damping fixed those failures. Stronger damping missed the existing flat-rest tolerance by 0.22 mm. I reduced it and reran without changing the tolerance. In an extra spacing check, one of 74 seed 42 rows had two centres only 5 cm apart along the rail and its first slab rested slightly inclined. Both settled and lifted. A looser pile is allowed this round.

The first build lacked the initial crack animation argument. I added the idle default. The first browser route aimed through a raised rail at a fallen half. The rail can hide it from that side. Walking to the drop side gave a clear pickup at both sizes. Upper slabs can still hide lower ones.

I did not exhaust seeds, pickup orders, slopes or crowded landing areas, play a full-length road, test other browsers or hardware, or check a hosted build. The look and feel await director review.
