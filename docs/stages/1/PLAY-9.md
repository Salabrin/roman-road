# Stage 1, play notes 9

2027-01-01. The director played **Stage 1 · 18 · 78dd781** and wrote:

> * There's an odd thing where a tile deforms if you press it up against other stones, I don't think that should be a thing
> * Let's add a more stony texture to the tiles and stones
> * The mining animation and pick look bad. Do some research into this and revise based on references. Actually, let's do this for all actions, even if we don't have proper art and models yet let's at least get the right action feel with the animations and tools
>
> The plants feel odd though:
>
> * You can remove them with hands, don't need the tool equipped
> * The way they get downsized is very game-mechanic, I'd like it do be a bit more realistic
> * Clearing feels a bit too easy and straight forward, at the start before you get any upgrades or workers it should be a bit more involved. What mini game can we have here to help with that? Or maybe it should just take a bit more time without an additional mechanic
> * I find myself holding LMB instead of tapping every time, I think that's a signal that we're doing something atypical and holding LMB should work

The deforming tile is the trimming the planner added in fix round 17.

## What was found

| Point | Found | Source |
|---|---|---|
| Why a mining animation looks bad | Body and tool start and stop together "like an animatronic"; the swing is "kind of SOFT"; the pick barely seems to hit. Wanted: motion that starts in the hips and torso and carries into the arms, a raised pick, the hand sliding down the grip, real acceleration on the drop, the pick bouncing off stone and sometimes wedging so it must be pried loose, and swings that vary. | [Why Skyrim's Mining Animation Is Bad, transcript](https://amara.org/subtitles/Q5YVPC9K0W0u/en/1/download/Why%20Skyrims%20Mining%20Animation%20Is%20Bad.en.txt) |
| Real pick technique | Feet apart, one ahead. Raised over the shoulder. The hand near the head slides down the handle to meet the other as it falls. The head's momentum does the work; the user guides. | [Engineer Fix](https://engineerfix.com/what-is-a-pickaxe-and-how-do-you-use-one/) |
| Making a hit land | No blend into the impact pose, a brief pause when the blow lands, shake scaled to the weight of the blow, particles, a reaction in the thing struck that starts fast and ends slow. | [Game Developer](https://www.gamedeveloper.com/programming/the-role-of-animations-in-hit-effects) |
| Real brush cutting | Cut with a slicing motion, not hacking; both hands under control; hooked blades cut on the pull. | [US Forest Service handtools guide](https://www.fs.usda.gov/t-d/pubs/htmlpubs/htm05232810/page08.htm) |

Not found: a source on how spade and rammer strokes should be animated. The proposals for those rest on the same principles.

## What the planner proposes

1. **Slabs stay rigid.** Trimming goes. To keep paving finishable, enclosed gaps up to about 25 cm fill by themselves with small packing stones and sand; only larger holes need a stone.
2. **Stone looks like stone.** Grain, speckle, tool marks, chipped edges, and a different tone per stone.
3. **One set of rules for every swing.** The body moves first and the view with it; a wind-up; the tool speeds up into the blow; a short stop when it lands; the tool bounces; the thing struck reacts; swings vary a little so they never loop.
4. **Each tool as it is really used.** Pick: over the shoulder, top hand slides down, bounces off rock, now and then wedges and is levered out, which is when a stone breaks free. Spade: drive in, lever back, lift and throw, three beats. Rammer: lifted with both hands and dropped under its own weight. Billhook: one hand gathers stems, the other slices them on the pull. Hammer: short blows from the wrist. Tools get believable proportions and silhouettes.
5. **Clearing, with no mini-game.** Hold to keep cutting. Plants are cut only with the billhook. A cut severs stems near the ground; what is cut falls and lies as brush. Brush is gathered by hand and thrown off the road, and nothing can be dug or rammed under it. A woody shrub leaves a stump, dug round with the spade and pulled out like a buried stone.
