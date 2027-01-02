import {clearingLessons} from './clearingLessons.ts'
import { poleLocked } from '../rules/line.ts'
import { canPull, bush } from '../rules/clearing.ts'
import { tuning as t } from '../tuning.ts'
import { tools } from '../content.ts'
import type { Tool } from '../content.ts'
import { pavedLength, finished } from '../rules/paving.ts'
import type { Road } from '../rules/road.ts'
import { words } from '../words.ts'
import type { Target } from './land.ts'

const element = (selector: string) => document.querySelector<HTMLElement>(selector)!
const toolKey = element('#tool b'), toolName = element('#tool span')
const count = element('#count'), hint = element('#hint'), look = element('#look')
const aim = element('#aim')

const meter = element('#meter'), green = element('#meter i'), marker = element('#meter b')
const teach = element('#teach')
const clearingTip=clearingLessons()
const taught=new Set<string>()
let timer=0
element('#wider').textContent = words.wider

declare const __COMMIT__: string
element('small').textContent = words.stamp + ' · ' + __COMMIT__

function label(node: HTMLElement, value: string) {
  if (node.textContent !== value) node.textContent = value
}

export function hud(road: Road, tool: Tool, target: Target | undefined, inReach: boolean,
  locked: boolean, fallback: boolean, offer: boolean, holding: number | undefined, nearFeet: boolean) {
  meter.hidden = holding === undefined
  if (holding !== undefined) {
    green.style.left = road.green * 100 + '%'
    green.style.width = t.zoneWidth * 100 + '%'
    marker.style.left = Math.min(1, holding / t.meterMs) * 100 + '%'
  }
  const total = pavedLength(road)
  const held = road.held !== null || road.block.carried
  label(toolKey, String(tools.indexOf(tool) + 1))
  label(toolName, road.block.carried ? words.block : tool === 'hands' && held ? words.carried : words.tool[tool])
  const l=road.line
  if(l.poles)label(toolName,words.survey+' × '+l.poles)
  label(count,l.accepted?words.finished(total,l.length)+'   ·   '+words.reward(l.coins):'')
  count.hidden=!l.accepted
  label(look, fallback ? words.drag : words.look)
  look.hidden = locked

  const kind = target?.kind
  if(l.nodes.length>2)taught.add(words.teachPull)
  teach.classList.toggle('surveying',!!l.poles && kind!=='pole')
  const cutting=tool==='billhook'&&inReach&&kind==='clump'&&!!road.plants[target!.index].cuts
  const reminder=clearingTip(road,cutting,performance.now(),tool)
  if(reminder&&!held&&!l.poles){
    window.clearTimeout(timer)
    label(teach,reminder)
    teach.hidden=false
  }else if(!l.accepted){
    label(teach,words.teach)
    teach.hidden=false
  } else if(l.missing<0 && !l.stretches.length && !held && !road.armful.length){
    label(teach,!l.poles?words.supply:!l.nodes.length?words.first:words.next)
    teach.hidden=false
  } else if(l.poles && l.nodes.length===2 && !taught.has(words.teachPull)){
    label(teach,words.teachPull)
    teach.hidden=false
  } else if (road.held!==null) {
    const line=road.slabs.has(road.held)?words.turn:words.split
    if(!taught.has(line)){
      taught.add(line)
      label(teach,line)
      teach.hidden=false
      window.clearTimeout(timer)
      timer=window.setTimeout(()=>{teach.hidden=true},t.teachHammerMs)
    }
  } else teach.hidden=true
  aim.hidden=kind==='tablet'
  const stone = kind === 'paved' || kind === 'loose'
  const carrying = tool === 'hands' && held
  const clear = cutting
  const add = target?.kind==='loose' && road.held!==null && road.slabs.has(road.held) && road.slabs.has(target.index)
  const lift = tool === 'hands' && ((!held && stone) || (add && road.stack.length<t.stackLimit))
  const dig = tool === 'spade' && (kind === 'ground' || kind === 'exposed')
  const ram = tool === 'rammer' && kind === 'ground'
  const mine = tool === 'pick' && kind === 'boulder'
  const block = tool==='hands' && target?.kind==='block'
  const bundle=road.armful.length>0
  if(bundle) label(toolName,words.bundle)
  const usable = tool!=='hands' || block || lift || carrying || bundle || kind==='brush' || kind==='stump' || kind==='pole' || kind==='bundle' || kind==='poles' || !!l.poles
  aim.classList.toggle('active', inReach && usable)
  let line = ''
  if (finished(road)) line = words.complete
  else if(kind==='tablet')line=''
  else if(kind==='poles'||kind==='bundle')line=l.accepted&&!l.poles?(tool==='hands'?words.takePoles:words.poles):''
  else if(kind==='pole'&&tool==='hands'&&inReach)line=poleLocked(road,target!.index)?words.locked:words.remove
  else if(l.poles)line=l.closed?words.place:''
  else if(road.dragging)line=''
  else if(kind==='brush'&&tool==='hands'&&!held&&inReach)
    line=road.brush.find(a=>a.id===target!.index)?.fall!==undefined?words.dragTree:words.gather
  else if(bundle) line=words.discard
  else if (road.block.carried && inReach) line=words.place
  else if (carrying && !road.block.carried && !block && !offer && !add) line = nearFeet ? words.place : words.toss
  else if (inReach && target) {
    if(kind==='stump') line=canPull(road,road.plants[target.index])?words.pull:words.roots
    else if(clear && bush(road.plants[target.index])) line=words.side
    else if (lift) line = words.lift
    else if (clear) line = road.plants[target.index].cuts > 1 ? words.large : words.clear
    else if (dig) line = words.dig
    else if (ram) line = words.ram
    else if (kind === 'boulder') line = mine ? words.mine : words.pick
  }
  hint.hidden = !line
  label(hint, line)
  return { highlight: inReach && (block || kind === 'boulder' || kind === 'exposed' || lift || (kind === 'clump' && tool!=='billhook')),
    mark: inReach && (dig || ram), ready: inReach }
}
