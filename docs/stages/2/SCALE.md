# Scale in the game: a proposal

2027-01-02. Planner's proposal. The director chose "View and drawn sizes only" (D64). It follows the director's note in the art thread on its scale sheet: "Let's scale up or down to match realisim". He has not yet said that about the game's own sizes; this page asks.

Real sizes below are general knowledge from the art thread and the planner, not sourced. Game sizes are read from `src/tuning.ts` and `src/main.ts` at build 10.

## What does not match a real person

| Thing | In the game | Real | Why it is as it is |
|---|---|---|---|
| Eye height | 1.75 m | about 1.58 m for a 1.70 m person | Never set on purpose. |
| Vertical view angle | 71 degrees | People judge sizes best nearer 55 to 60 | Never set on purpose. A wide angle makes near things at the edges look large and far things small. |
| Carried loads | Drawn about 1.8 m ahead of the eye | Held against the body, under a metre | Pushed out so a true-size stone does not fill the screen. |
| Reach | 3.5 m | About 1.5 to 2 m with a tool | The director's request (reach "up to ~3.5"). |
| Walking speed | 3.4 m/s | Walking is about 1.4 m/s | A game convention; never set on purpose. |
| Spade as drawn | 1.76 m long, blade 0.45 × 0.46 m | About 1.05 m long, blade about 0.2 × 0.3 m | The drawn tool was sized to its bite. |
| Spade bite | 0.75 × 1.2 m per stroke | One real spadeful is about 0.2 × 0.3 m | The director's request for faster work. |
| Rammer print | 1.6 m across | A rammer head is about 0.3 m | The director's request for faster work. |
| Raw stone | 0.62 × 0.68 × 0.4 to 0.6 m, roughly 450 to 650 kg | One person carries 20 to 30 kg, a stone about 0.22 m across | Sized to yield slabs. |
| Slab | 0.45 to 0.75 m across, 0.20 m thick, roughly 150 to 200 kg; four carried | As above | The size of a real paving stone of a Roman road, as the planner recalls it; unverified. |
| Quarry block | 0.6 × 0.6 × up to 1.2 m, about a tonne | Moved with levers and rollers by several men | Sized to yield four to six slabs. |
| Contract board | 2 m wide | About 1 m | Never set on purpose. |
| Far gate banner | 7.5 m tall | | Deliberate: a landmark to walk towards. |

## What the planner recommends

**Change now, cheap and with no effect on the work:**

1. Eye height to 1.60 m.
2. Vertical view angle to about 60 degrees, with the hands and tools re-framed to match. This is the change most likely to make sizes feel right.
3. Carried loads held closer and lower, so only their upper part is in view.
4. Draw the spade and rammer at real sizes. The bite and the print stay as large as they are; the stroke can read as two or three quick cuts.
5. Contract board to about 1 m wide.

**Keep, and say so:** reach, walking speed, the size of the bite and the print. They were chosen for pace, and realism there costs time the director has already found too long.

**The stones are the real question.** The slabs are the right size for the road; it is one person carrying them that is not real. Three ways to go:

- **A. Keep it as a convention.** One person carries real-size stones. No cost. This is what the game does now.
- **B. Real loads, real handling.** A slab is moved one at a time by walking it end over end or levering it, slowly; a quarry block is split where it lies. Honest, and much slower. It fits better once hired workers exist (stage 3), when two men can carry a slab.
- **C. Smaller stones.** Paving of small setts about 0.2 m across that one person can carry. The road would need five to ten times as many pieces and would no longer look like a Roman road.

The planner recommends **A for now**, and to take up **B when hired workers arrive**.
