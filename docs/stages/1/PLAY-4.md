# Play notes 4, on build Stage 1 · 06

2026-12-31. The director's words, then what other games do, then what the planner proposes. Nothing here is approved until the director says so.

## The director's words

> * The release action on stones should be a short throw
> * What I meant with the rammer is a hold and release with a sweet spot, Gear of War reload style, releasing on the green does a fast ram that rams the layer a bit deeper. Sweet spot changes every ram
> * Let's have clearer indication when something is in or out of range
> * Let's improve the animation for digging, it looks more like sweeping now
> * Let's have a clearer indication when a phase is done
>
> Do research on the requested changes before applying, let's see what other games do

## What other games do

| Point | Found | Source |
|---|---|---|
| Throwing a carried thing | Amnesia: left click picks up when the cursor turns into a hand, the wheel moves it nearer or further, right click throws. Throw is a separate, deliberate input. | [Amnesia controls](https://www.ludo.guide/guide/amnesia-the-dark-descent/basic-controls) |
| Timed release | Gears of War: one press starts the reload and a line runs along a bar; a second press in the grey area is quicker, in the white area quickest with a small damage bonus, and in the black area the gun jams and takes longer than doing nothing. The page does not say the zones move between reloads. | [Active Reload](https://gearsofwar.fandom.com/wiki/Active_Reload) |
| In or out of range | Amnesia changes the cursor to a hand only when the thing can be taken. A small first-person game adds an outline and a key prompt only while the player is "in range of an interactable object and it looking at it". Shooters change the crosshair's shape for state and its colour for a valid target. | [Amnesia controls](https://www.ludo.guide/guide/amnesia-the-dark-descent/basic-controls), [Edge Case devlog](https://smnthgn.itch.io/edge-case/devlog/972567/devlog-5-interaction-outline-and-prompt), [crosshair design](https://www.gamedeveloper.com/design/-ux-design-methodology-of-keeping-cross-hair-design-on-track) |
| A phase is done | PowerWash Simulator: at about 99% the surface flashes and the last specks are removed for the player; a list of what is left appears near the end; a key shows remaining dirt. | [TV Tropes](https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/PowerWashSimulator), [GamesRadar tips](https://gamesradar.com/powerwash-simulator-tips) |
| Digging animation | Nothing useful found: reviews of digging games do not describe the motion. The proposal below rests on how a spade is really used, not on a source. | none |

## What the planner proposes

1. **Stones.** Letting go tosses the stone a short way along the line of sight, about a metre and a half, in a low arc. Looking down near the feet sets it down almost in place, so a pile can still be built. Aiming at a paving place still snaps the stone in (D27).
2. **Rammer.** Hold to raise it; a marker runs along a bar by the crosshair; let go in the green for a fast blow that firms the ground more. The green sits somewhere new each time. Proposed, since the director did not say: letting go outside the green is an ordinary blow with no penalty, and holding to the end is an ordinary blow too. Gears punishes a miss, but there trying is a choice; here every blow is a try.
3. **Range.** Crosshair has two clear states: a faint dot when nothing workable is in reach, a bright ring when something is. The stone or plant aimed at gets an outline, and the dig or ram spot gets a mark on the ground. Aiming at something workable just out of reach shows the faint dot and the words "Step closer".
4. **Digging.** Three beats in a loop while the button is held: drive the blade down into the ground, lever back, lift and toss the clod toward the heap. The ground drops on the drive; the clod lands on the heap. View only; the rules do not change.
5. **Phase done.** When a job finishes on a tile: the last traces finish themselves, the tile flashes once, one sound plays, and a line says what was done and what comes next, such as "Dug. Now ram." The job list ticks. The sound would be the first in the game.
