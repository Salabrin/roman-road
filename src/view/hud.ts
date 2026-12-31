import { jobs, tools } from '../content.ts'
import type { Tool } from '../content.ts'
import { dug } from '../rules/bed.ts'
import { next, finished, openGround } from '../rules/road.ts'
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
  locked: boolean, fallback: boolean, point?: { x: number, z: number }) {
  const total = finished(road)
  const held = road.held !== null
  label(toolKey, String(tools.indexOf(tool) + 1))
  label(toolName, tool === 'hands' && held ? words.carried : words.tool[tool])
  label(count, words.finished(total, road.tiles.length))
  label(look, fallback ? words.drag : words.look)
  look.hidden = locked

  const tile = target && road.tiles[target.tile]
  const job = tile && next(tile)
  const kind = target?.kind
  const stone = kind === 'exposed' || kind === 'loose'
  const carrying = tool === 'hands' && held
  const canDrop = carrying && (kind === 'ground' || kind === 'open') && point && openGround(road, point)
  const canLift = !held && stone && tool === 'hands'
  const needed = tools.find(key => jobs[key] === job)
  const wantsLift = job === 'dig' && tile && tile.stones.some(s => s.place === 'exposed') &&
    (tool === 'hands' || kind === 'exposed' || (dug(tile.bed) && !tile.stones.some(s => s.place === 'buried')))
  const usable = job === 'clear' ? kind === 'clump' : job === 'lay' ? held && kind === 'slot'
    : kind === 'ground' && !wantsLift
  aim.classList.toggle('active', inReach && !!(canLift || canDrop || (usable && needed === tool)))
  let line: string
  if (total === road.tiles.length) line = words.complete
  else if (target && !inReach && (tile || stone || carrying)) line = words.closer
  else if (carrying) line = job === 'lay' ? words.slot : words.drop
  else if (canLift) line = words.lift
  else if (kind === 'loose') line = words.toHands
  else if (!job) line = words.aim
  else if (job === 'done') line = words.done
  else if (wantsLift) line = tool === 'hands' ? words.lift : words.toHands
  else if (needed && tool !== needed) line = words.switchTo(words.need[job], tools.indexOf(needed) + 1, needed)
  else if (job === 'dig' && dug(tile!.bed) && tile!.stones.some(s => s.place === 'buried')) line = words.pocket
  else if (job === 'clear' && kind === 'clump' && tile!.plants[target.index].cuts > 1) line = words.large
  else line = words[job]
  label(hint, line)
}
