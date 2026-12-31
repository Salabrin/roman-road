import { tuning as t } from '../tuning.ts'
import { tools } from '../content.ts'
import type { Tool } from '../content.ts'
import { readings, finished } from '../rules/road.ts'
import type { Road } from '../rules/road.ts'
import { words } from '../words.ts'
import type { Target } from './land.ts'

const element = (selector: string) => document.querySelector<HTMLElement>(selector)!
const toolKey = element('#tool b'), toolName = element('#tool span')
const count = element('#count'), hint = element('#hint'), look = element('#look')
const aim = element('#aim')

const meter = element('#meter'), green = element('#meter i'), marker = element('#meter b')
const notice = element('#notice'), title = element('#jobs strong')
const steps = words.steps.map(name => {
  const row = document.createElement('li')
  row.textContent = name
  element('#jobs ol').append(row)
  return row
})
let tileId = 0, until = 0

export function completed(id: number, step: number, now: number, final: boolean) {
  tileId = id
  if (id !== 0) { until = 0; return }
  until = now + t.noticeMs
  label(notice, final ? words.complete : words.notices[step])
}

declare const __COMMIT__: string
element('small').textContent = words.stamp + ' · ' + __COMMIT__

function label(node: HTMLElement, value: string) {
  if (node.textContent !== value) node.textContent = value
}

export function hud(road: Road, tool: Tool, target: Target | undefined, inReach: boolean,
  locked: boolean, fallback: boolean, now: number, holding: number | undefined, nearFeet: boolean) {
  meter.hidden = holding === undefined
  if (holding !== undefined) {
    green.style.left = road.green * 100 + '%'
    green.style.width = t.zoneWidth * 100 + '%'
    marker.style.left = Math.min(1, holding / t.meterMs) * 100 + '%'
  }
  notice.hidden = now >= until
  if (target && target.tile >= 0 && (notice.hidden || inReach)) tileId = target.tile
  label(title, words.tile(tileId + 1))
  const state = readings(road.tiles[tileId])
  steps.forEach((row, i) => row.classList.toggle('checked', state[i]))
  const total = finished(road)
  const held = road.held !== null
  label(toolKey, String(tools.indexOf(tool) + 1))
  label(toolName, tool === 'hands' && held ? words.carried : words.tool[tool])
  label(count, words.finished(total, road.tiles.length))
  label(look, fallback ? words.drag : words.look)
  look.hidden = locked

  const tile = target && road.tiles[target.tile]
  const kind = target?.kind
  const stone = kind === 'exposed' || kind === 'loose'
  const carrying = tool === 'hands' && held
  const clear = kind === 'clump' && (tool === 'billhook' || (tool === 'hands' && !held))
  const lift = tool === 'hands' && !held && stone
  const dig = tool === 'spade' && (kind === 'ground' || kind === 'exposed')
  const ram = tool === 'rammer' && kind === 'ground'
  const mine = tool === 'pick' && kind === 'boulder'
  const pave = carrying && kind === 'slot'
  const offer = carrying && inReach && !!tile && kind !== 'paved'
  const usable = clear || lift || dig || ram || mine || pave || (carrying && !offer)
  aim.classList.toggle('active', inReach && usable)
  let line = ''
  if (total === road.tiles.length) line = words.complete
  else if (carrying && !offer) line = nearFeet ? words.place : words.toss
  else if (inReach && target) {
    if (pave) line = words.slot
    else if (lift) line = words.lift
    else if (clear) line = tile!.plants[target.index].cuts > 1 ? words.large : words.clear
    else if (dig) line = words.dig
    else if (ram) line = words.ram
    else if (kind === 'boulder') line = mine ? words.mine : words.pick
  }
  hint.hidden = !line
  label(hint, line)
  return { highlight: inReach && (kind === 'boulder' || stone || kind === 'clump'),
    mark: inReach && (dig || ram), ready: inReach && (usable || carrying) }
}
