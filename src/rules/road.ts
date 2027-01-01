import { rooted, tangled, gather, discard, canPull, cut, disturb, type Plant, type Bundle } from './clearing.ts'
import { finishPatches } from './cleanup.ts'
import { supply, rockScale } from './supply.ts'
import { joints, rebuild, sandAt } from './joints.ts'
import { blockAt, blockSite, load, mason, strike } from './masonry.ts'
import { contains, roughHeight, type Laid } from './polygon.ts'
import { Stones } from './stones.ts'
import { tuning as t } from '../tuning.ts'
import { brush, cells, digRadius, slump, span, exposure, inside, makeGround, rockFace, sample, patch, ramRadius, wedge } from './bed.ts'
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

export function start(seed: number) {
  let state = seed >>> 0
  function random() {
    state = nextSeed(state)
    return state / 4294967296
  }
  const count = (min: number, max: number) => min + Math.floor(random() * (1 + max - min))
  const physics = new Stones(seed)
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
      const height=roughHeight(seed,buried.length)
      const y = -height / 2 - t.coverMin - random() * (t.coverMax - t.coverMin)
      buried.push({ ...p, id: buried.length, height, y, tilt: (2 * random() - 1) * t.maxTilt, exposure: 0 })
    }
  }
  const boulders = supply(buried, random, seed)
  for (const b of boulders) physics.rock(b)
  const block=mason(boulders[0],buried.length+boulders.reduce((n,b)=>n+b.capacity,0))
  physics.block(block)
  const road = {
    block, slabs:physics.slabs, joints:joints(),
    brush:[] as Bundle[],armful:[] as Bundle[],nextBundle:0,impact:[] as Contact[],
    seed, plants, bed, buried, boulders, paving: [] as Laid[],
    soil: soil(),
    remainder: 0, biteSeed: seed >>> 0, randomState: state, green: 0,
    stack:[] as number[],
    get held(){return this.stack.at(-1)??null},
    physics, loose: physics.loose,
    ready: { billhook:0, spade: 0, rammer: 0, pick: 0, hammer: 0 },
  }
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
export type Order =
  | { tool: 'hammer', facing: Point, timeMs: number }
  | { tool: 'pick', first: number, timeMs: number, point?: Point & { y: number } }
  | { tool:'billhook', point:Point, from:Point, timeMs:number }
  | { tool:'hands', target:'gather', point:Point }
  | { tool:'hands', target:'discard', point:Point, from:Point }
  | { tool:'hands', target:'pull', id:number }
  | { tool: 'spade', point: Point, from: Point, velocity?: Point, timeMs: number }
  | { tool: 'rammer', holdMs: number, point: Point, timeMs: number }
  | { tool: 'hands', target: 'loose' | 'paved', id: number }
  | { tool: 'hands', target: 'toss', from: Point, point: Point & { y: number } }
  | { tool: 'hands', target: 'pave', point: Point, angle?:number }
  | { tool: 'hands', target:'load'|'block' }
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
  const loose = road.loose.filter(s => Math.abs(s.x) < t.width/2 + t.stoneLength).map(footprint)
  for(const i of road.bed.active) wakeBank(road,cells[i])
  slump(road.bed, p => cover(road,p)>0 || plantAt(road,p) >= 0 || !!pavedAt(road,p) || sandAt(road,p) || blockAt(road,p) ||
    road.buried.some(s => rockFace(s,p)) || loose.some(covers => covers(p)))
  const dirty = new Set<number>()
  for (const i of road.bed.active) dirty.add(Math.floor(cells[i].z/span))
  for (const id of dirty) road.physics.changed((id+0.5)*span,span/2)
}

function useHands(road: Road, order: Extract<Order, { tool: 'hands' }>) {
  if(order.target==='gather') return gather(road,order.point)
  if(order.target==='discard') return discard(road,order.from,order.point)
  if(order.target==='pull'){
    const a=road.plants[order.id]
    if(!a || road.held!==null || road.block.carried || !canPull(road,a)) return false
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
  if(order.target==='load') return load(road)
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
    rebuild(road,origin)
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
  if (order.tool === 'hammer') return strike(road,order.timeMs,order.facing)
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
  if (order.tool === 'hands') return useHands(road, order)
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
  const near=(a:Point)=>Math.abs(a.z-p.z)<=t.cleanupReach+t.slabMax
  const roots=road.plants.filter(a=>(a.cuts||a.stump)&&near(a))
  const rocks=road.buried.filter(near)
  const loose=road.loose.filter(near).map(s=>({s,has:footprint(s)}))
  const paving=road.paving.filter(near)
  const plant=(q:Point)=>roots.some(a=>rooted(a,q)) || tangled(road,q)
  const blocked=(q:Point)=>plant(q) || loose.some(a=>a.has(q)) || blockAt(road,q) ||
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
      if(inside(q)) dirt.add(sample(q))
      return mark('dirt',q)
    }
    const stone=loose.find(a=>a.has(q))
    if(stone){hitLoose.add(stone.s.id);return mark('rock',q)}
    const slab=paving.find(a=>contains(a.vertices,q))
    if(slab){hitSlabs.add(slab);return mark('slab',q)}
    if(sandAt(road,q) || blockAt(road,q) || stoneAt(road,q) ||
      road.boulders.some(b=>Math.hypot(b.x-q.x,b.z-q.z)<=t.boulderRadius*rockScale(b)+0.02)) return mark('rock',q)
    if(!inside(q)) return mark('verge',q)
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
    for(const a of roots) cut(road,a,p,from)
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
      for(const s of rocks) if(exposure(road.bed,s)){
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
