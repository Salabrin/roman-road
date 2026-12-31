import { jobs, tools } from '../content.ts'
import type { Tool } from '../content.ts'
import { dug, type spadePhase } from '../rules/bed.ts'
import { next, finished } from '../rules/road.ts'
import type { Road } from '../rules/road.ts'
import { words } from '../words.ts'
import type { Target } from './land.ts'

const element = (selector: string) => document.querySelector<HTMLElement>(selector)!
const toolKey = element('#tool b'), toolName = element('#tool span')
const count = element('#count'), hint = element('#hint'), look = element('#look')
const aim = element('#aim')

declare const __COMMIT__: string
element('small').textContent = words.stamp + ' · ' + __COMMIT__

function label(node: HTMLElement, value: string) {
  if (node.textContent !== value) node.textContent = value
}

export function hud(road: Road, tool: Tool, target: Target | undefined, inReach: boolean,
  locked: boolean, fallback: boolean, phase?: ReturnType<typeof spadePhase> | 'returning') {
  const total = finished(road)
  label(toolKey, String(tools.indexOf(tool) + 1))
  label(toolName, tool === 'hands' && road.held ? words.carried : words.tool[tool])
  label(count, words.finished(total, road.tiles.length))
  label(look, fallback ? words.drag : words.look)
  look.hidden = locked
  const tile = target && road.tiles[target.tile]
  const job = tile && next(tile)
  const exposed = tile?.stones.some(s => s.place === 'exposed')
  const lifting = job === 'dig' && exposed && (tool === 'hands' || target?.kind === 'exposed' ||
    (dug(tile!.bed) && !tile!.stones.some(s => s.place === 'buried')))
  const needed = lifting ? 'hands' : tools.find(key => jobs[key] === job)
  const wrongTile = road.held && target && road.held.tile !== target.tile && tool === 'hands'
  const kind = target?.kind
  const carrying = tool === 'hands' && road.held && next(road.tiles[road.held.tile]) === 'dig'
  const onTarget = lifting ? kind === 'exposed' : job === 'clear' ? kind === 'clump'
    : job === 'lay' ? kind === (road.held ? 'slot' : 'pile') : kind === 'ground'
  const valid = carrying ? kind === 'drop' || kind === 'pile' : onTarget && needed === tool
  aim.classList.toggle('active', phase ? phase === 'seated' : valid && !wrongTile && inReach)
  let line: string
  if (total === road.tiles.length) line = words.complete
  else if (phase) line = phase === 'expired' ? words.returning : words[phase]
  else if (carrying) line = wrongTile ? words.returnStone : valid && !inReach ? words.closer : words.drop
  else if (wrongTile) line = words.local
  else if (!job) line = tool === 'hands' && road.held ? words.slot : words.aim
  else if (job === 'done') line = words.done
  else if (lifting) line = tool === 'hands' ? words.lift : words.toHands
  else if (needed && tool !== needed) line = words.switchTo(words.need[job], tools.indexOf(needed) + 1, needed)
  else if (!inReach) line = words.closer
  else if (job === 'dig' && dug(tile!.bed)) line = words.pocket
  else if (job === 'lay') line = road.held ? words.slot : words.pile
  else if (job === 'clear' && target?.kind === 'clump' && tile!.plants[target.index].cuts > 1) line = words.large
  else line = words[job]
  label(hint, line)
}
