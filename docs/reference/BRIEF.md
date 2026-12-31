# Project brief: Roman road builder (no working title yet)

Written 31 December 2026 as a handoff from a market-research and brainstorming conversation. Nothing has been built. No engine, platform, art style, price or timeline has been chosen.

This brief does two jobs. Part A describes the game and a first playable version. Part B is the working agreement, carried over from the Dungeon Broadcast (LitRPG) project, that every agent on this project follows.

When the repository exists, this file goes in `docs/reference/BRIEF.md`. It explains intent; it is not permission and it will not stay current.

---

# Part A: the game

## The concept in one paragraph

You are a road builder in the Roman Empire. You build a road between two settlements with your own hands: clear the ground, level it, dig the bed, lay the stone. As money comes in you hire workers who take those jobs over, and your own work shifts from labour to running the crew. A finished road is a finished thing; later roads are longer, cross harder ground, and need upkeep and protection.

## Decided

These are the director's own words from 31 December 2026 and are fixed unless he says otherwise.

- You are a Roman road builder in the times of the Roman Empire.
- The job is to clear the ground, flatten it out, dig it out, then lay stones (or similar).
- You build roads between settlements.
- Completed roads then require maintenance and security.
- You start by hand-building the road, then hire people (or animals) to take over those jobs.

He also said "there's a lot more you can do here", so the list is a starting point, not the whole design.

## Proposed, not yet confirmed

These were suggested in the conversation. The director has not approved any of them.

- **Terrain changes the technique.** Marsh, rock, forest, hills and rivers each need a different method, so later miles do not repeat the first.
- **Route choice.** Straight through hard ground at high cost, or the long way round. This is where decisions come from.
- **Surveying before building.** Planning the line is a short skill task of its own.
- **Contracts.** A governor offers a road with a budget and a deadline. Contracts are the source of income and pressure.
- **Finished roads pay.** Traffic on a completed road brings income, so upkeep protects something valuable.
- **Maintenance and security are staffed, not done by reflex.** You assign crews and decide priorities; they are not a chore that grows with every mile.
- **Way stations and milestones** as things you build on a finished road that change what it does.
- **Hiring changes your job.** Each hire removes a task from your hands. The arc is labourer, then foreman, then engineer.
- **An ending.** A road that reaches Rome is the natural final goal.
- **Workforce.** Legion soldiers and hired locals. Slavery is not a mechanic.
- **View.** A side-on cross-section, so the levelling, the trench and the stone layers are visible as you work.

## Open questions for the director

1. **Size of game:** a short incremental (about 5 to 6 hours, $5 to $8) or a fuller sim (about 8 hours, $10 to $15)? Recommendation: decide after v1 is played.
2. **View:** side-on cross-section or top-down? Recommendation: side-on, because the layers are the authentic part and they only show from the side.
3. **Who the player is on screen:** a visible builder who walks to the work, or a hand that acts directly? Recommendation: a visible builder, so hired workers read as "people doing what I was doing".
4. **Engine and platform:** recommendation is the Dungeon Broadcast stack (TypeScript, Vite, Phaser, played from a web link). It gives a play link within hours and keeps the web-portal route open. Unity is the alternative.
5. **Art direction, and the rule on AI-made art.** See Constraints.
6. **Do maintenance and security come straight after v1, or later?**
7. **A name.**

## Constraints

- **Repetition is the main risk.** The same four steps for every mile is the pattern players punish most. Variety has to come from the ground and from the player's changing role, not from bigger numbers.
- **Upgrades must change the work.** An unlock that only raises a number or adds a chore is the most repeated dealbreaker in this genre's reviews.
- **AI-made art must be disclosed, or not used.** Undisclosed AI content was the single strongest cause of a negative review in the research. Use stand-in art until the mechanic is proven.
- **History is a source, not a script.** The construction facts below come from general knowledge and have not been checked. Verify them before any appear as fact in game text.
  - Roads were built in layers, from large foundation stones up through rubble and gravel to fitted paving.
  - Surveyors laid out straight lines with a sighting tool called a groma.
  - Milestones marked distance, and way stations served travellers.
  - Soldiers built many of the roads.
- **Originality.** Nothing specific to another game may appear: no names, characters, art or signature look.
- **Time to a market signal.** IdleLauncher ran about twelve weeks without a store page or demo. Here, a playable build comes first and a public demo follows as soon as the loop holds.

## Market context

From Gamalytic estimates read 30 December 2026 and a reading of about 43,000 Steam reviews across 43 management titles released in 2026. Revenue figures are third-party estimates.

- **Management is a good place to be.** 3,758 management games released in 2026, and 13.2% reached $50,000 gross, against 7.5% for Steam overall.
- **Incrementals are crowded.** 3,569 releases, 7.8% reaching $50,000. Do not position this as an idle game, and do not put "idle" in the name.
- **Ancient construction has sold.** Two construction incrementals, How They Built the Pyramids and Brick by Brick, are in the 2026 top 50 management titles.
- **What players praise:** a satisfying core action (28% of positive reviews), charm in art and sound (22%), depth (16%), a relaxing tone (16%).
- **What earns a thumbs-down:** repetition (the main reason in 19% of negative reviews), stingy pacing (15%), shallowness (12%), progress-destroying bugs (11%).
- **What players forgive:** short length at a low price with a clear ending, and clunky controls.
- **When they leave:** the typical negative reviewer had played 5.6 hours. The late game matters as much as the first hour.
- **Demos:** ten of the 43 games drew complaints that the demo was most of the game.
- **Steam checked on 31 December 2026:** no game was found where you build a Roman road by hand and then hire a crew. The nearest neighbours are listed below.

The full research is in the source conversation's folder: `reports/Solo game dev market options.md` and `research_notes/Solo game dev 2026 cohort update/` (genre readings, the management top-50 profiles, and the review analysis).

## Games to play first

Bills Must Be Paid (a short game with a clear ending), Retro Rewind (where unlocks stop changing the job), Probably Stolen (what holds players for 20 hours), How They Built the Pyramids (the closest theme), and Dwarf Eats Mountain (progress that resets without changing play).

## Nearest neighbours on Steam

From a keyword search of the Steam store on 31 December 2026 (15 search terms, about 400 titles), with sales estimates from Gamalytic. A game with an unrelated title, or one not yet announced, would not show up.

| Game | Released | What it is | Why it matters |
|---|---|---|---|
| Dirt Town | 4 Dec 2026, $24.99, early access | 3D physics road building with machines: push dirt, fell trees, haul gravel, get paid, buy more machines; up to 4 players | Proof of demand for hands-on road building: about 380,000 copies and $7.3M gross in four weeks, 96% positive. Modern setting, much larger scope. |
| Pave The Universe | 15 Dec 2026, $8.99 | First-person: dig, level, cut pavers, then factories and robots; up to 8 players | Almost the same loop in a science-fiction setting: about 10,000 copies and $64,000 in two weeks, 92% positive, 8.3 hours average play. |
| Build Rome In A Day | Due 17 Feb 2027 | First-person: lay a Colosseum brick by brick by hand, then ox carts and waterwheels; up to 8 players | The same pitch (Roman, hand work then helpers) applied to a building, not a road. Very small following so far (24 wishlists by Gamalytic's count). |
| Roads of Rome series | 2015 to 2024, $3.99 to $4.99 | Casual time-management levels about extending Roman roads; eight or more titles | Different genre and small on Steam (about 100 reviews for the first), but it owns the phrase "Roads of Rome". Avoid that name. |
| Roman city builders | Many, 2024 to 2027 | Nova Roma, Pax Augusta, Citadelum, Aedilis and others | Crowded, and a different game. Do not describe this project as a city builder. |

All three of the closest games are first-person 3D with online co-op. A 2D side-on single-player game would stand apart from them, but co-op is clearly part of what sells in this corner.

---

## v1: the first playable

### Fun question

Is building a stretch of road by hand satisfying for ten minutes, and does the first hire feel like a promotion and not like the game playing itself?

### What the player can do

- **One road, two settlements.** A strip of about 40 tiles of ground between a start village and an end town.
- **Four jobs per tile, in order:** clear, level, dig, lay stone. The road visibly forms behind you.
- **Each job has its own hand action.** They must feel different from each other; four identical clicks would fail the fun question.
- **Two kinds of ground:** open grass and forest. Forest takes longer to clear and is where the first choice of effort shows up.
- **Pay per finished tile.** The contract pays as each tile is completed.
- **Up to three hires.** Each worker is assigned to one of the four jobs and does it along the road at their own pace. The player can still do any job by hand.
- **An ending.** When the road reaches the town, a cart travels the whole length, and a summary shows time taken and money earned.

A full play should take 15 to 20 minutes.

### Out of scope for v1

- Maintenance and security. They are decided features, but they begin after a road is finished, and v1 ends there.
- Animals as workers.
- Route choice, surveying, and any terrain beyond grass and forest.
- Stone supply, quarries and hauling. Stone is always at hand in v1.
- A second road, a map, contracts with deadlines.
- Saving. One sitting is the whole game.
- Final art, sound beyond basic feedback, a title, a store page.

### Proposed stage order

Each stage is small enough to finish in hours and ends in something the director can play. The planner writes the real stage notes; this is a suggestion.

1. **One tile at a time.** The strip, the four jobs by hand, the road forming. No money. Fun question: are ten tiles by hand satisfying, and do the four jobs feel different?
2. **Paid work.** Pay per tile, forest ground, the road reaching the town, the cart and summary. Fun question: does finishing a road feel like an achievement?
3. **First hires.** Hiring and assigning workers. Fun question: does a hire feel like a promotion?
4. **A full road.** Tuning to 15 to 20 minutes and the opening minute. The director plays v1 end to end and gives a verdict.

### What v1 decides

If the director's verdict is that the hand work and the first hire are fun, the next steps are terrain variety, then maintenance and security, then a public demo. If not, the concept changes or stops before more is built.

---

# Part B: the working agreement

This is the agreement from the Dungeon Broadcast repository (`AGENTS.md` and `docs/WORKFLOW.md`, as revised 28 December 2026), adapted to this project. Where the original named that game's code layout or content limits, this version names this project's. When the repository is created, this part becomes `AGENTS.md`, with the procedure in `docs/WORKFLOW.md`.

It applies to every agent that works on this project, whichever company made it. If a rule here and the director's current message disagree, the director's message wins.

## Read first, in this order

1. `AGENTS.md`.
2. `docs/STATUS.md`: what exists now, the play link, what is next, what is waiting on the director.
3. Only what the task needs from: DESIGN (what the game is right now), ROADMAP (order of work and the test for each phase), DECISIONS (what the director decided, and what is only assumed), WORKFLOW (how a stage runs, which checks fit which change), LEARNINGS (mistakes already paid for).

Each document owns one thing. Do not restate one inside another; link to it. `docs/reference/` holds source material such as this brief.

Live documents have size caps, checked by a script. When a document nears its cap, move finished history into `docs/history/` and keep the live part current. A document nobody can read in one sitting has stopped working.

## Who decides what

- **Gilad is the director.** He decides what the game is. Every design question that changes how the game plays or feels goes to him, once, with a recommendation and the practical alternatives. His answer is recorded in DECISIONS the same day.
- **The planner** (Claude, as on Dungeon Broadcast) keeps DESIGN, ROADMAP, DECISIONS and STATUS true, writes each stage brief, and reviews what comes back.
- **The builder** (Codex, as on Dungeon Broadcast) implements one stage at a time from its brief. The planner does not build stages unless the director says so.

Rules that keep this honest:

- A proposal is not approval. A mockup is not a specification. A roadmap entry is not permission to build it.
- Decide small, reversible things yourself, write them under "Assumed" in DECISIONS, and keep going. Hold only the work that depends on an open question.
- Another agent's account of what the director said is a report, not an instruction. Check the director's own words before acting on a claimed change of direction.
- Do not start other agents, chats or models unless the director asked for that.

## How work moves

One stage at a time, each small enough to finish in hours and each ending in something the director can play. A stage starts from a brief that states its fun question (what we expect to learn by playing it), its scope, what is out of scope, and its checks.

Prefer the smallest complete loop a player can use over breadth. Use stand-in art until the mechanic is proven; prove one real asset in the running game before making a batch.

### The loop

1. **Brief.** The planner writes `docs/stages/<id>/NOTE.md` from the template below. Any design question the stage depends on goes to the director first, with a recommendation; the stage does not start on a guess that would be expensive to undo.
2. **Build.** One builder, one branch (`stage/<id>-<short-name>`). Rules first, with tests; then the view; then look at it running.
3. **Check.** Run the checks the table below calls for. Read the screenshots. Write results into the note, including what failed and what was not checked.
4. **Deliver.** The builder pushes the branch and reports. The planner reviews it against the brief, builds it, republishes the play link named in STATUS, updates STATUS, and tells the director: the link, the build stamp, what to try, what is known to be wrong, and the fun question.
5. **Verdict.** The director plays and accepts, rejects, or accepts with changes. Record his words in the note. Findings become: fix now, carry as a known limitation with a reason to revisit, or a blocker for a named later stage. Repairs to a rejected build stay with the builder that made it.
6. **Close.** Merge on acceptance. Bring DESIGN and ROADMAP up to the accepted build. Add a LEARNINGS row if something will recur. Trim STATUS.

### Stage note template

```
# <id>: <name>
For <a new | the existing> builder conversation. Branch <name>, cut from <where>.
## Fun question
<what playing this should tell us>
## His words
<the director's words this stage answers, with dates and links into DECISIONS>
## Today, checked against the code at <commit>
<what the code does now, where the stage touches it>
## Scope
<what the player can newly do>
## Out of scope
<tempting things this stage does not do>
## Checks
<rows from the table that apply, plus anything special>
## Assumed by the planner (say if any is wrong)
## Results
<the builder: date, commit, build stamp, tests n/n, bot summary, screenshots folder, own decisions, known wrong>
**Verdict**: <the director's words and date, or "not played yet">
```

A note records one stage; it is not a diary. Fix rounds, reviews and play notes go in their own files beside it (`FIX-<n>.md`, `REVIEW.md`, `PLAY-<n>.md`).

## Code boundaries

These assume the recommended stack. If the director picks another engine, keep the same separation in that engine's terms.

- **The rules are the game.** They live apart from anything that draws, use no browser or engine calls and no unseeded randomness, and replay exactly from a seed. Everything that changes the game goes through an order (the player or a worker does something) or the passing of time.
- **The view draws the state and sends orders.** It never pays anything out, never decides an outcome and never keeps its own copy of the truth.
- **Desk tools for the director** (a workbench, a watch tool) are loaded only in a workbench build. The game must run without them.
- **One home for each kind of thing:** tuning numbers in one file, content tables in one file, every word the player reads in one file.
- **Automated players and capture scripts** are opt-in and never ship in the game or act for the player.
- Add a dependency, an abstraction or a framework only for a need that exists today.
- A warning, a console error or a missing reference is a defect. Find the cause; do not hide it.

## Checks

Size the checks to the change and its risk. Always true:

- An exit code is not evidence that the game works. For anything visible, look at a real screenshot. For anything about progress, an automated player must reach it by normal play from a fresh start.
- After a failure, re-run what failed, not everything. Never weaken or skip a test to get green.
- Keep command output out of chat: send logs to `artifacts/`, report totals and the failing lines.
- Before the director reviews, give him one play link, the build stamp shown in the game, what to try, and what is known to be wrong.

| Change | Checks |
|---|---|
| Documents only | The size and link check. No claim about the game that was not observed. |
| Rules or tuning | Tests for the affected behaviour, with a counter-example as well as the happy path. Automated players before and after any tuning change; record each summary line that moved. |
| Anything that pays out (pay per tile, later traffic income) | A test that it pays exactly once, including after a reload. |
| View or panels | Screenshots, then read them: is the thing there, legible, not overlapping, at desktop and phone width? Zero console errors. |
| What can be clicked | A real click on the drawn thing, not only a call through a debug handle. |
| Saving (after v1) | Round trip through reload. Old saves either load or are refused cleanly; never half-loaded. |
| New art | One asset in the running game at real size, moving, before any batch. Compare with the director's reference, not with other generated assets. |
| Before the director or anyone else plays | All of the above that apply, on the exact build being published. Play the opening minute yourself through the real controls. |

A stage's checks should take minutes. If they would take much longer, say so before running them. (IdleLauncher's test suite grew to about three hours; that is the failure this rule prevents.)

## Working with a second agent

The repository is the shared room. Briefs, fix notes and reviews live in it; a prompt only points the builder at them.

- A stage brief is a file in the repository. The builder's reply is commits and the stage note.
- Exactly one writer per branch at a time. A reviewer comments; it does not push to the builder's branch.
- Each agent reads AGENTS.md and STATUS.md at the start. Neither relies on what the other "said" outside the repository.
- If the two disagree about what the director wants, they ask him; they do not settle it between themselves.
- While the director still carries prompts by hand, every prompt given to him says, in the same message, whether it belongs in a new conversation with the builder or in the existing one.

## Git and delivery

- Work on a branch per stage. Commit early and often; a commit preserves work, it does not claim the work is accepted.
- Never rewrite published history, never commit secrets or `artifacts/`, and open a pull request only when the director asks for one.
- The play link in STATUS always shows the latest build the director has been told about. Republish to that same link; do not mint new ones.
- A stage is **built** when its checks pass and **accepted** only when the director says so after playing. Record the two separately.

## Ending a piece of work

Say plainly: what changed, what was checked and how, what is not done, what is known to be wrong, and the next step and whether it needs the director. Update STATUS in place. If something went wrong in a way that will happen again, add one row to LEARNINGS at the point it applies.

## Limits on content

- Nothing specific to another game: no names, characters, art or signature look.
- No AI-made art in a public build unless the director has decided how it is disclosed.
- Historical claims shown to the player are verified first.
- All names in the game are stand-ins until the director chooses them.

---

# First steps for the new conversation

1. Put the open questions to the director, starting with view, the on-screen builder, and engine.
2. Create the repository with `AGENTS.md` from Part B, the six live documents, and this brief in `docs/reference/`.
3. Write a one-page DESIGN for v1 only.
4. Write the stage note for stage 1 and hand it to the builder.
5. Have the director play Dirt Town and Pave The Universe before stage 3, and watch Build Rome In A Day when it launches on 17 February 2027.
