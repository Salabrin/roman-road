import {walkStep} from './walking.ts'
import {grip,type Drag} from './drag.ts'
import {grow} from './limbs.ts'
import {contract,planned,survey,type Survey} from './line.ts'
import {settleFee} from './joints.ts'
import { rooted, tangled, gather, discard, canPull, sweep, sever, disturb, type Plant, type Bundle } from './clearing.ts'
import { finishPatches } from './cleanup.ts'
import { supply, rockScale } from './supply.ts'
import { joints, rebuild, sandAt } from './joints.ts'
import { blockAt, blockSite, load, mason, strike } from './masonry.ts'
import { contains, rawBlock, type Laid } from './polygon.ts'
import { Stones } from './stones.ts'
import { tuning as t } from '../tuning.ts'
import { brush, cells, digRadius, slump, span, exposure, makeGround, rockFace, sample, patch, ramRadius, wedge } from './bed.ts'
import type { Point, Embedded } from './bed.ts'
import { fit, footprint, pavedAt, covered, pressFlat } from './paving.ts'
import { soil, wakeBank, launch, pressDirt, settle, cover, skim, refreshCaps, buriedLoose, extent, ground } from './soil.ts'

export function scatter(random: () => number, count: number, margin: number, gap: number, from: number, prior: Point[]) {
  const spots: Point[] = []
  const near = prior.filter(p => p.z >= from - gap)
  const start = Math.max(from, margin), end = Math.min(from + t.supplySpan, t.length - margin)
  for (let attempt = 0; spots.length < count && attempt < t.scatterAttempts; attempt++) {
    const x = (random() - 0.5) * (t.width - 2 * margin)
    const z = start + random() * (end - start)
    if (near.every(p => Math.hypot(x - p.x, z - p.z) >= gap)) {
      near.push({ x, z })
      spots.push({ x, z })
    }
  }
  if (spots.length < count) throw new RangeError('Scatter attempt limit reached for ' + count + ' spots')
  return spots
}

const nextSeed = (state: number) => (Math.imul(1664525, state) + 1013904223) >>> 0

export function start(seed: number,end:number=t.gateDistance) {
  let state = seed >>> 0
  function random() {
    state = nextSeed(state)
    return state / 4294967296
  }
  const count = (min: number, max: number) => min + Math.floor(random() * (1 + max - min))
  const line=contract(end)
  const physics = new Stones(seed,line.houses)
  const raw=physics.raw
  function find(id:number){
    const stone=rawBlock(seed,id)
    raw.set(id,stone)
    return stone
  }
  const bed = makeGround(random() * 2 * Math.PI)
  const plants: Plant[] = []
  const buried: Embedded[] = []
  for (let i = 0; i < t.length / t.supplySpan; i++) {
    const from = i * t.supplySpan
    for (const p of scatter(random, count(t.plantsMin, t.plantsMax), t.plantMargin, t.plantGap, from, plants)) {
      const roll = random()
      plants.push({ ...p, ...t.plants[roll < t.smallChance ? 0 : roll < 1 - t.largeChance ? 1 : 2] })
    }
    for (const p of scatter(random, count(t.buriedMin, t.buriedMax), t.stoneMargin, t.stoneGap, from, buried)) {
      const {height,vertices}=find(buried.length)
      const y = -height / 2 - t.coverMin - random() * (t.coverMax - t.coverMin)
      buried.push({ ...p, id: buried.length, vertices,height, y, tilt: (2 * random() - 1) * t.maxTilt, exposure: 0 })
    }
  }
  const boulders = supply(buried, random, seed,raw)
  for (const b of boulders) physics.rock(b)
  const block=mason(boulders[0],buried.length+boulders.reduce((n,b)=>n+b.seams,0))
  physics.block(block)
  const road = {
    line, block, slabs:physics.slabs, joints:joints(),
    gatherWait:0,dragging:undefined as Drag|undefined,brush:[] as Bundle[],armful:[] as Bundle[],nextBundle:0,impact:[] as Contact[],
    seed, raw, plants, bed, buried, boulders, paving: [] as Laid[],
    soil: soil(),
    remainder: 0, biteSeed: seed >>> 0, randomState: state, green: 0,
    stack:[] as number[],
    get held(){return this.stack.at(-1)??null},
    physics, loose: physics.loose,
    ready: { billhook:0, spade: 0, rammer: 0, pick: 0, hammer: 0 },
  }
  // Scatter from the same seed after the initial grassland sample.
  // Keep a working apron at the gates and around the mason.
  const free=(p:Point)=>!line.houses.some(h=>Math.abs(p.x-h.x)<2.6&&Math.abs(p.z-h.z)<2.8)&&
    !boulders.some(b=>Math.hypot(p.x-b.x,p.z-b.z)<2.3)&&Math.hypot(p.x-block.x,p.z-block.z)>1.7
  const spot=()=>({x:(random()-.5)*27,z:-10+random()*56})
  for(let i=0;i<t.scattered;i++){
    const p=spot()
    if(free(p)&&Math.abs(p.x)>3.4) plants.push({...p,...t.plants[count(0,2)]})
  }
  for(let z=0;z<t.woodsDepth;z+=1.12)for(let x=0;x<t.woodsWidth;x+=1.12){
    const p={x:x-t.woodsWidth/2+.25+random()*.36,z:t.gateDistance/2-t.woodsDepth/2+z+random()*.4}
    if(free(p)&&plants.every(a=>Math.hypot(p.x-a.x,p.z-a.z)>.78)) plants.push({...p,...t.plants[random()<.64?2:1]})
  }
  for(let i=0;i<t.siteStones;i++){
    const p=spot()
    if(!free(p)||Math.abs(p.x)<3.4||buried.some(a=>Math.hypot(p.x-a.x,p.z-a.z)<1))continue
    const id=block.next++,{height,vertices}=find(id)
    buried.push({...p,id,vertices,height,y:-height/2-t.coverMax,tilt:0,exposure:0})
  }
  for(const p of plants)grow(p,seed)
  moveGreen(road)
  return road
}

function moveGreen(road: { randomState: number, green: number }) {
  // Draw once from the allowed span, skipping the previous zone's vicinity.
  const left = Math.max(0, road.green - t.zoneShift - t.zoneMin)
  const right = Math.max(t.zoneMin, road.green + t.zoneShift)
  road.randomState = nextSeed(road.randomState)
  const draw = (left + Math.max(0, t.zoneMax - right)) * road.randomState / 4294967296
  road.green = draw < left ? t.zoneMin + draw : right + draw - left
}

export function greenHit(road: Road, holdMs: number) {
  const marker = holdMs / t.meterMs
  return marker >= road.green && marker <= road.green + t.zoneWidth
}

export type Road = ReturnType<typeof start>
export type Order = Survey
  | { tool: 'hammer', facing: Point, timeMs: number }
  | { tool: 'pick', first: number, timeMs: number, point?: Point & { y: number } }
  | { tool:'billhook', aimed?:number, point:Point & {y?:number}, from:Point, timeMs:number }
  | { tool:'hands', target:'gather', point:Point, from?:Point }
  | { tool:'hands', target:'drag', id:number, from:Point }
  | { tool:'hands', target:'haul', delta:Point }
  | { tool:'hands', target:'release' }
  | { tool:'hands', target:'discard', point:Point, from:Point }
  | { tool:'hands', target:'pull', id:number }
  | { tool: 'spade', point: Point, from: Point, velocity?: Point, timeMs: number }
  | { tool: 'rammer', holdMs: number, point: Point, timeMs: number }
  | { tool: 'hands', target: 'loose' | 'paved', id: number }
  | { tool: 'hands', target: 'toss', from: Point, point: Point & { y: number } }
  | { tool: 'hands', target: 'pave', point: Point, angle?:number }
  | { tool: 'hands', target:'load'|'block', facing?:Point }
  | { tool: 'hands', target:'set', point:Point }
  | { tool: 'hands', target: 'drop'|'pile', point: Point }

export function plantAt(road: Road, p: Point) {
  return road.plants.findIndex(a=>rooted(a,p))
}

export function stoneAt(road: Road, p: Point) {
  return road.loose.find(s => Math.abs(s.z - p.z) < t.stoneLength && footprint(s)(p)) ??
    road.buried.find(s => {
      const face = rockFace(s, p)
      return face && road.bed.depth[sample(p)] >= -face.top
    })
}

export function advance(road: Road, elapsedMs: number) {
  if (!(elapsedMs > 0 && Number.isFinite(elapsedMs))) return
  const l=road.line
  if(l.phase==='summary')return
  if(l.phase==='cart'){
    l.travel=Math.min(l.length,l.travel+elapsedMs*t.cartSpeed/1000)
    if(l.travel>=l.length)l.phase='summary'
    return
  }
  if(l.accepted)l.elapsed+=elapsedMs
  road.gatherWait=Math.max(0,road.gatherWait-elapsedMs)
  road.remainder += elapsedMs
  let ticks = Math.floor(road.remainder / t.stepMs)
  road.remainder -= ticks * t.stepMs
  while (ticks && (road.bed.active.size || road.soil.active.size || road.soil.flights.length ||
      (road.soil.supports.size && road.loose.some(a=>!a.sleeping)))) {
    settle(road)
    if (road.bed.active.size) settleBed(road)
    road.physics.advance(road,t.stepMs)
    if (road.soil.supports.size) refreshCaps(road)
    ticks--
  }
  if (ticks) road.physics.advance(road,ticks*t.stepMs)
}

function settleBed(road: Road) {
  // Covered columns behave as solid boundaries. Work in the same
  // fixed steps as loose bodies, including in a long browser frame.
  const loose = road.loose.map(footprint)
  for(const i of road.bed.active) wakeBank(road,cells[i])
  slump(road.bed, p => !planned(road,p) || cover(road,p)>0 || plantAt(road,p) >= 0 || !!pavedAt(road,p) || sandAt(road,p) || blockAt(road,p) ||
    road.buried.some(s => rockFace(s,p)) || loose.some(covers => covers(p)))
  const dirty = new Set<number>()
  for (const i of road.bed.active) dirty.add(Math.floor(cells[i].z/span))
  for (const id of dirty) road.physics.changed((id+0.5)*span,span/2)
}

function useHands(road: Road, order: Exclude<Extract<Order, { tool: 'hands' }>,Survey>) {
  if(order.target==='drag')return grip(road,order.id,order.from)
  if(order.target==='release'){
    if(!road.dragging)return false
    road.dragging=undefined
    return true
  }
  if(order.target==='haul'){
    const {x,z}=order.delta
    if(!road.dragging||!(Math.hypot(x,z)<=t.reach))return false
    walkStep(road,road.dragging.feet,x,z)
    return true
  }
  if(order.target==='gather') return gather(road,order.point,order.from)
  if(order.target==='discard') return discard(road,order.from,order.point)
  if(order.target==='pull'){
    const a=road.plants[order.id]
    if(!a || road.armful.length || road.held!==null || road.block.carried || !canPull(road,a)) return false
    a.stump=false
    road.armful.push({id:road.nextBundle++,kind:a.size,roots:true,x:a.x,z:a.z,angle:0,flat:false})
    return true
  }
  if(road.armful.length) return false
  const b=road.block
  if(b.carried){
    if(order.target!=='set') return false
    const site=blockSite(road,order.point)
    if(!site) return false
    Object.assign(b,site,{carried:false})
    road.physics.block(b)
    return true
  }
  if(order.target==='block'){
    if(b.load!==null || road.held!==null) return false
    b.carried=true
    road.physics.block()
    return true
  }
  if(order.target==='load') return load(road,order.facing)
  if (order.target === 'drop' || order.target==='pile') {
    const {point:p}=order
    if (road.held===null || !(Math.abs(p.x)<=t.walkX && p.z>=t.walkStart && p.z<=t.length+t.walkPast)) return false
    const ids=order.target==='pile'?road.stack.splice(0):[road.stack.pop()!]
    for(const id of ids) road.physics.putDown(id,p,ground(road,p)+cover(road,p))
    return true
  }
  if (order.target === 'toss') {
    if (road.held === null || !road.physics.toss(road.held, order.from, order.point, ground(road,order.from)+cover(road,order.from))) return false
    road.stack.pop()
    return true
  }
  if (order.target === 'pave') {
    const {x,z,vertices,angle,reason}=fit(road,order.point,order.angle)
    if(road.held===null || reason) return false
    pressFlat(road,vertices)
    const id=road.held
    const origin={x,z}
    road.paving.push({...origin,vertices,angle,id,rise:t.slabSeat})
    road.line.laid++
    rebuild(road,origin)
    settleFee(road)
    road.physics.changed(origin.z,t.slabMax+t.packLimit)
    road.stack.pop()
    return true
  }
  if (!('id' in order) || road.stack.length>=t.stackLimit) return false
  if (road.held!==null && (!road.slabs.has(road.held) || !road.slabs.has(order.id))) return false
  if (order.target === 'paved') {
    const i = road.paving.findIndex(p => p.id === order.id)
    if (i < 0 || covered(road,road.paving[i])) return false
    const [p] = road.paving.splice(i, 1)
    rebuild(road,p)
    road.physics.changed(p.z,t.slabMax+t.packLimit)
  } else if (buriedLoose(road,order.id) || !road.physics.take(order.id)) return false
  refreshCaps(road)
  road.stack.push(order.id)
  return true
}

export function apply(road: Road, order: Order, puffs?: Point[]): boolean {
  if(road.line.phase!=='work')return false
  if(road.dragging&&!(order.tool==='hands'&&(order.target==='haul'||order.target==='release')))return false
  if(order.tool==='hands' && ['accept','poles','bundle','leave','plant','unplant'].includes(order.target)){
    const revision=road.line.revision
    const ok=survey(road,order as Survey)
    if(road.line.revision!==revision)settleFee(road,true)
    return ok
  }
  if (order.tool === 'hammer') return strike(road,order.timeMs)
  if (order.tool === 'pick' && order.first>=0) {
    const b = road.boulders.find(b => b.first === order.first)
    if (!b || !Number.isFinite(order.timeMs) || order.timeMs < road.ready.pick) return false
    if (order.point && !Number.isFinite(order.point.x+order.point.y+order.point.z)) return false
    road.impact=[{material:'rock',x:order.point?.x??b.x,z:order.point?.z??b.z}]
    road.ready.pick = order.timeMs + t.pickMs
    if (++b.hits === t.chipsPerStone) {
      b.hits = 0
      b.remaining--
      road.physics.rock(b)
      road.physics.shed(b, b.nextStone++, order.point)
      if (!b.remaining) road.boulders.splice(road.boulders.indexOf(b), 1)
    }
    return true
  }
  if (order.tool === 'hands') return !road.line.poles && useHands(road, order as Exclude<typeof order,Survey>)
  if(!order.point) return false
  const {tool,timeMs}=order,p=order.point
  if(!Number.isFinite(timeMs+p.x+p.z) || timeMs<road.ready[tool] ||
    Math.abs(p.x)>extent || p.z< -t.apron || p.z>t.length+t.apron) return false
  const ram=tool==='rammer',pick=tool==='pick',dig=tool==='spade',hook=tool==='billhook'
  if(ram && !(Number.isFinite(order.holdMs) && order.holdMs>=0)) return false
  const from=dig || hook ? order.from : p
  if(!Number.isFinite(from.x+from.z)) return false
  if(dig && order.velocity && !(Math.hypot(order.velocity.x,order.velocity.z)<=t.speed*(1+t.pavingBoost)+1e-6)) return false
  const hard=ram && greenHit(road,order.holdMs)
  const radius=ram?ramRadius:dig?digRadius:pick?t.pickRadius:t.sliceRadius
  const seed=nextSeed(road.biteSeed), bite=wedge(p,from,seed)
  const touches=(q:Point)=>dig?bite(q)>0:Math.hypot(p.x-q.x,p.z-q.z)<=radius
  const near=(a:Point)=>Math.abs(a.z-p.z)<=t.cleanupReach+t.slabMax && Math.abs(a.x-p.x)<=t.cleanupReach+t.slabMax
  const roots=road.plants.filter(a=>(a.cuts||a.stump||a.crown)&&near(a))
  if(dig)for(const a of roots)if(a.crown || (a.stump&&!a.pried)){
    const radius=a.stump?t.roots:a.size*t.rootRadius
    patch(a,radius,radius,(_,q)=>{
      if(!planned(road,q) || !touches(q))return
      if(a.crown && rooted(a,q))a.crown=false
      if(a.stump && !rooted(a,q) && Math.hypot(q.x-a.x,q.z-a.z)<=t.roots)a.pried=true
    })
  }
  const rocks=road.buried.filter(near)
  const loose=road.loose.filter(near).map(s=>({s,has:footprint(s)}))
  const paving=road.paving.filter(near)
  const plant=(q:Point)=>roots.some(a=>rooted(a,q)) || tangled(road,q)
  const blocked=(q:Point)=>!planned(road,q) || plant(q) || loose.some(a=>a.has(q)) || blockAt(road,q) ||
    sandAt(road,q) || paving.some(a=>contains(a.vertices,q))
  const marks=new Map<Contact['material'],Contact>()
  function mark(material:Contact['material'],q:Point){
    if(!marks.has(material)) marks.set(material,{x:q.x,z:q.z,material})
  }
  const hitLoose=new Set<number>(), hitSlabs=new Set<Laid>()
  const dirt=new Set<number>()
  function inspect(q:Point){
    if(plant(q)) return mark('plant',q)
    if(cover(road,q)>0) {
      dirt.add(sample(q))
      return mark('dirt',q)
    }
    const stone=loose.find(a=>a.has(q))
    if(stone){hitLoose.add(stone.s.id);return mark('rock',q)}
    const slab=paving.find(a=>contains(a.vertices,q))
    if(slab){hitSlabs.add(slab);return mark('slab',q)}
    if(sandAt(road,q) || blockAt(road,q) || stoneAt(road,q) ||
      road.boulders.some(b=>Math.hypot(b.x-q.x,b.z-q.z)<=t.boulderRadius*rockScale(b)+0.02)) return mark('rock',q)
    if(!planned(road,q)) return mark('verge',q)
    const i=sample(q)
    mark(road.bed.depth[i]<t.firmDepth?'earth':road.bed.firmness[i]===1?'firm':'loose',q)
  }
  inspect(p)
  patch(p,radius,radius,(_,q)=>{if(touches(q)) inspect(q)})
  for(const {s} of loose) if(touches(s) && !cover(road,s)) hitLoose.add(s.id)
  if(pick || ram){
    for(const id of hitLoose) road.physics.jostle(id,p,ram)
    for(const s of hitSlabs) s.rise=pick?t.slabLift:0
    pressDirt(road,p,radius,ram?(hard?t.greenPower:1):0,plant)
  }
  if(hook){
    sever(road,sweep(road.plants,order.point,from,order.aimed))
  }else{
    for(const a of roots) if(Math.hypot(a.x-p.x,a.z-p.z)<=radius+(a.stump?t.rootCore:a.size*t.rootRadius)){
      if(ram) a.flat=true
      if(pick && a.stump) a.pried=true
    }
  }
  if(!hook){
    const removed=dig?skim(road,p,from,seed,plant):0
    const masked=(q:Point)=>blocked(q)||cover(road,q)>0||dirt.has(sample(q))
    const {volume}=brush(road.bed,p,ram?(hard?t.greenPower:1):0,rocks,masked,from,seed,pick)
    const extra=pick?0:finishPatches(road,p,ram,blocked,puffs).volume
    if(dig) {
      road.biteSeed=seed
      if(volume+removed+extra>0) launch(road,from,p,volume+removed+extra,order.velocity)
      patch(p,t.cleanupReach,t.cleanupReach,(i,q)=>{
        if(road.bed.depth[i]>0)for(const s of road.line.stretches)if(contains(s.poly,q))road.line.dug.add(s.id)
      })
      for(const s of rocks) if(exposure(road.bed,s,q=>planned(road,q))){
        road.buried.splice(road.buried.indexOf(s),1)
        road.physics.unearth(s)
      }
    }
    disturb(road,p,ram?ramRadius:pick?t.pickRadius:t.digWidth/2,ram)
    road.physics.changed(p.z,t.cleanupReach)
  }
  road.impact=[...marks.values()]
  road.ready[tool]=timeMs+(dig?t.strokeMs:ram?(hard?t.fastBeatMs:t.ramBeatMs):pick?t.pickMs:t.hookMs)
  if(ram) moveGreen(road)
  return true
}

export type Contact=Point & {material:'earth'|'loose'|'firm'|'dirt'|'slab'|'rock'|'plant'|'verge'}
