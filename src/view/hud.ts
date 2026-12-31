import { tuning as t } from '../tuning.ts'
import { jobs, sequence, tileTools, tools } from '../content.ts'
import type { Tool } from '../content.ts'
import { dug } from '../rules/bed.ts'
import { next, finished } from '../rules/road.ts'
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
  const step = sequence.indexOf(next(road.tiles[tileId]))
  steps.forEach((row, i) => {
    const status = i < step ? 'checked' : i === step ? 'current' : ''
    if (row.className !== status) row.className = status
  })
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
  const pave = carrying && kind === 'slot' && job === 'lay'
  const canLift = !held && stone && tool === 'hands'
  const needed = tileTools.find(key => jobs[key] === job)
  const wantsLift = job === 'dig' && tile && (tile.blocked || tile.stones.some(s => s.place === 'exposed')) &&
    (tool === 'hands' || kind === 'exposed' || (dug(tile.bed) && !tile.stones.some(s => s.place === 'buried')))
  const work = needed === tool && kind === 'ground' && !wantsLift && (job === 'dig' || job === 'ram')
  const rock = kind === 'boulder'
  const usable = (rock && tool === 'pick') || canLift || (carrying && kind !== 'slot') || pave || work ||
    (job === 'clear' && tool === 'billhook' && kind === 'clump')
  aim.classList.toggle('active', inReach && !!usable)
  let line: string
  if (total === road.tiles.length) line = words.complete
  else if (carrying) line = pave ? words.slot : nearFeet ? words.place : words.toss
  else if (!inReach) line = ''
  else if (rock) line = tool === 'pick' ? words.mine : words.pick
  else if (canLift) line = words.lift
  else if (kind === 'loose') line = words.toHands
  else if (!job) line = words.aim
  else if (job === 'done') line = words.done
  else if (wantsLift) line = tool === 'hands' ? words.lift : words.toHands
  else if (needed && tool !== needed) line = words.switchTo(words.need[job], tools.indexOf(needed) + 1, needed)
  else if (job === 'dig' && dug(tile!.bed) && tile!.stones.some(s => s.place === 'buried')) line = words.pocket
  else if (job === 'clear' && kind === 'clump' && tile!.plants[target.index].cuts > 1) line = words.large
  else line = words[job]
  hint.hidden = !line
  label(hint, line)
  return { highlight: inReach && (rock || stone || kind === 'clump'), mark: work && inReach, ready: inReach && !!usable }
}
