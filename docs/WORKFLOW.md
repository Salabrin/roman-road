# WORKFLOW

How a stage runs. Who decides what, the code boundaries and the rules that are always true are in [AGENTS.md](../AGENTS.md).

## The loop

A stage starts from a brief that states its fun question (what we expect to learn by playing it), its scope, what is out of scope, and its checks.

1. **Brief.** The planner writes `docs/stages/<id>/NOTE.md` from the template below. Any design question the stage depends on goes to the director first, with a recommendation; the stage does not start on a guess that would be expensive to undo.
2. **Build.** One builder, one branch (`stage/<id>-<short-name>`). Rules first, with tests; then the view; then look at it running.
3. **Check.** Run the checks the table below calls for. Read the screenshots. Write results into the note, including what failed and what was not checked.
4. **Deliver.** The builder pushes the branch and reports. The planner reviews it against the brief, builds it, republishes the play link named in STATUS, updates STATUS, and tells the director: the link, the build stamp, what to try, what is known to be wrong, and the fun question.
5. **Verdict.** The director plays and accepts, rejects, or accepts with changes. Record his words in the note. Findings become: fix now, carry as a known limitation with a reason to revisit, or a blocker for a named later stage. Repairs to a rejected build stay with the builder that made it.
6. **Close.** Merge on acceptance. Bring DESIGN and ROADMAP up to the accepted build. Add a LEARNINGS row if something will recur. Trim STATUS.

## Stage note template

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

## Checks

| Change | Checks |
|---|---|
| Documents only | `node scripts/check-docs.mjs` (sizes and links). No claim about the game that was not observed. |
| Rules or tuning | Tests for the affected behaviour, with a counter-example as well as the happy path. Automated players before and after any tuning change; record each summary line that moved. |
| Whole-road runs | Suspended by the director on 2027-01-01: "Let's minimize these tests for now, I don't care about the whole road yet". And: "Just verify the basic actions work and how hard it is to place a tile". Until he says otherwise, a round runs `npm test`, the build, a short real-control run of each basic action, and a casual paving run that counts stones offered and refused. `npm run test:roads` and the whole-road automated player are not run and not reported. |
| Anything that pays out (pay per tile, later traffic income) | A test that it pays exactly once, including after a reload. |
| View or panels | Screenshots, then read them: is the thing there, legible, not overlapping, at a desktop window and at a small laptop window (1280x720)? Zero console errors. Phone width is not checked in v1 (DECISIONS A2). |
| What can be clicked or used | A real key press and mouse click through the game's own controls on the drawn thing, not only a call through a debug handle. |
| Saving (after v1) | Round trip through reload. Old saves either load or are refused cleanly; never half-loaded. |
| New art | One asset in the running game at real size, moving, before any batch. Compare with the director's reference, not with other generated assets. |
| Before the director or anyone else plays | All of the above that apply, on the exact build being published. Play the opening minute yourself through the real controls. |

A stage's checks should take minutes. If they would take much longer, say so before running them.

## Working with a second agent

The repository is the shared room. Briefs, fix notes and reviews live in it; a prompt only points the builder at them.

- A stage brief is a file in the repository. The builder's reply is commits and the stage note.
- Exactly one writer per branch at a time. A reviewer comments; it does not push to the builder's branch.
- Each agent reads AGENTS.md and STATUS.md at the start. Neither relies on what the other "said" outside the repository.
- If the two disagree about what the director wants, they ask him; they do not settle it between themselves.
- While the director still carries prompts by hand, every prompt given to him says, in the same message, whether it belongs in a new conversation with the builder or in the existing one.
