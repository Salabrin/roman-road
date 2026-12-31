import { jobs, tools } from '../content.ts'
import type { Tool } from '../content.ts'
import { next, finished } from '../rules/road.ts'
import type { Road } from '../rules/road.ts'
import { tuning as t } from '../tuning.ts'
import { words } from '../words.ts'
import type { Target } from './land.ts'

const element = (selector: string) => document.querySelector<HTMLElement>(selector)!
const toolKey = element('#tool b'), toolName = element('#tool span')
const count = element('#count'), hint = element('#hint'), look = element('#look')
const meter = element('#meter'), zone = element('#meter i'), needle = element('#meter b')
const aim = element('#aim')

document.title = element('small').textContent = words.stamp
zone.style.left = t.fullFrom * 100 + '%'
zone.style.width = (t.fullTo - t.fullFrom) * 100 + '%'

function label(node: HTMLElement, value: string) {
  if (node.textContent !== value) node.textContent = value
}

export function hud(road: Road, tool: Tool, target: Target | undefined, inReach: boolean,
  locked: boolean, fallback: boolean, fill: number | null) {
  const total = finished(road)
  label(toolKey, String(tools.indexOf(tool) + 1))
  label(toolName, tool === 'hands' && road.carrying ? words.carried : words.tool[tool])
  label(count, words.finished(total, road.tiles.length))
  label(look, fallback ? words.drag : words.look)
  look.hidden = locked
  meter.hidden = fill === null
  if (fill !== null) {
    meter.style.setProperty('--fill', fill * 100 + '%')
    needle.style.left = fill * 100 + '%'
  }

  const job = target && next(road.tiles[target.tile])
  const needed = tools.find(key => jobs[key] === job)
  const onTarget = target && (target.kind === 'clump' || target.kind === 'bump' ||
    job === 'dig' || target.kind === (road.carrying ? 'slot' : 'pile'))
  aim.classList.toggle('active', !!onTarget && inReach && needed === tool)
  let line: string
  if (total === road.tiles.length) line = words.complete
  else if (!job) line = words.aim
  else if (job === 'done') line = words.done
  else if (needed && tool !== needed) line = words.switchTo(words.need[job], tools.indexOf(needed) + 1, needed)
  else if (!inReach) line = words.closer
  else if (job === 'lay') line = road.carrying ? words.slot : words.pile
  else line = words[job]
  label(hint, line)
}
