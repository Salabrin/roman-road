# 1: One tile at a time

For a new builder conversation. Branch `stage/1-one-tile`, cut from `main`.

## Fun question

Are ten tiles by hand satisfying, and do the four jobs feel different from each other?

## His words

- "The job is to clear the ground, flatten it out, dig it out, then lay stones (or similar)." 2026-12-31, [D2](../../DECISIONS.md).
- "You start by hand-building the road, then hire people (or animals) to take over those jobs." 2026-12-31, D5. This stage is the hand-building half only.
- "I'm going with F." 2026-12-31, D7: first-person 3D.
- "Let's go with the suggested stack" 2026-12-31, D8: TypeScript, Vite, Babylon.js, played from a web link.
- "Keep v1 to the scope in the brief." 2026-12-31, D6.

## Today, checked against the code at `f9316b8` (the first commit on `main`)

There is no game code. The repository holds documents and `scripts/check-docs.mjs` only. This stage creates the project: `package.json`, the Vite and TypeScript setup, the rules, the view and the tests.

## Scope

What the player can newly do:

- **Open the link and stand at the start village,** looking along a straight strip of 40 grass tiles that ends at a town. Village and town are a few stand-in boxes each.
- **Walk and look in first person** with W, A, S, D and the mouse. A click on the game captures the mouse; Escape releases it.
- **Hold one of four tools,** chosen with keys 1 to 4 or the mouse wheel. The player sees their hands and the tool, not a body.
- **Do the four jobs on any tile, in order for that tile:** clear, level, dig, lay stone. A tile does not wait for its neighbours.
- **Watch the road form.** Each job visibly changes the tile, and a tile with all four done is finished road.
- **Read a small heads-up display:** a crosshair, the tool in hand, how many tiles are finished out of 40, and a one-line hint for the tile being looked at (which job it needs next). The build stamp is shown in a corner.

The four hand actions to try (A3). Every count and time below is a starting value and lives in the tuning file.

| Job | Tool | Action | Starting values |
|---|---|---|---|
| Clear | Billhook | Aim at a clump of brush and click to cut it. One swing per clump. | 5 clumps per grass tile |
| Level | Rammer | Aim at a bump and hold the mouse button; the rammer pounds on its own rhythm while held. Move your aim to the next bump. | 4 bumps per tile, about 1.5 seconds each |
| Dig | Spade | Press and hold to drive the spade in while a meter fills, and release inside the marked zone for a full scoop. A mistimed release gives half a scoop. The trench deepens with each scoop. | 6 full scoops per tile |
| Lay stone | Hands | Click a stone on the pile beside the tile to pick it up, carry it, and click an empty slot in the trench to set it. One stone at a time. | 6 slots per tile |

Aim for about 45 to 60 seconds per tile by hand, so that ten tiles take 8 to 10 minutes.

How it is built:

- Rules first, with tests, in their own folder with no Babylon or browser imports. State is the 40 tiles and their job progress. The view sends orders that carry the raw input (which clump, how long held, where the meter was on release); the rules decide what that achieved.
- Tuning numbers in one file, content tables (tools, jobs, ground kinds) in one file, every word the player reads in one file.
- Everything the game needs is bundled into the build. No requests to other hosts, no fonts or scripts from a CDN. Set Vite's `base` to `./` so the build runs from any folder.
- The play link runs inside a sandboxed frame. Ask for mouse capture only from a click and catch a refusal; if capture is refused, fall back to looking around while the right mouse button is held. Do not use `alert`, `confirm` or `prompt`.

## Out of scope

- Money, pay per tile, any number that looks like currency.
- Forest ground. All 40 tiles are grass in this stage.
- Reaching the town as an event, the cart, the summary. Finishing all 40 tiles shows one plain line and nothing else.
- Workers and hiring.
- Layered road construction, named historical tools or terms shown as fact, any history text.
- Physics libraries, jumping, sprinting, falling, inventory.
- Saving, menus, settings, sound beyond a basic tick per action (sound may be skipped entirely).
- Real art, textures, lighting polish, a skybox beyond a flat colour.
- Touch and phone controls.
- Director desk tools. None are needed yet.

## Checks

From the table in [WORKFLOW](../../WORKFLOW.md#checks):

- **Rules or tuning.** Tests for each job: the happy path and a counter-example (for example, a job cannot be done out of order, a finished job cannot be done twice, a mistimed scoop gives half). A test that the same seed and the same orders give the same state.
- **Automated player.** An opt-in script that plays ten tiles to finished from a fresh start through orders alone, and prints one summary line (orders sent, simulated seconds per tile, tiles finished). It does not ship in the build.
- **View.** Screenshots at 1920x1080 and 1280x720 of: the start, each of the four jobs part-done, and a stretch of finished road. Read them. Zero console errors and warnings.
- **What can be used.** One run through the game's own keyboard and mouse controls in a real browser that finishes at least one whole tile. If mouse capture cannot be driven by the automation, say so and say what was done instead.
- **Before the director plays.** `npm run build` succeeds, and the built files run when served from a plain static folder. Play the opening minute yourself through the real controls.
- **Documents.** `node scripts/check-docs.mjs` passes.

All of these together should take minutes. Send logs to `artifacts/` and report totals and failing lines only.

## Assumed by the planner (say if any is wrong)

- The four hand actions and their starting values above (A3). The director has not seen them yet; they are what this stage tests.
- Tools are chosen by the player (keys 1 to 4), not switched automatically. Using the wrong tool does nothing and the hint says which job the tile needs.
- Jobs are in order per tile, and tiles are independent, so later workers can each run along the road.
- A stone pile sits beside every tile that is ready for stone, because stone is always at hand in v1.
- The player walks on flat ground and cannot fall into the trench or get stuck; how that is done is the builder's choice.
- Current stable versions of the tools on 2026-12-31 were `@babylonjs/core` 9.40, Vite 8.4, TypeScript 7.1 and Vitest 5.1. Use the current stable ones and record them.
- The planner publishes the play link from the built files after review; the builder does not publish.

## Results

To be filled in by the builder: date, commit, build stamp, tests n/n, automated player summary line, screenshots folder, own decisions, known wrong, and what was not checked.

**Verdict**: not played yet
