import { finishPatches } from './cleanup.ts'
import { supply } from './supply.ts'
import { joints, rebuild, sandAt } from './joints.ts'
import { blockAt, blockSite, load, mason, strike } from './masonry.ts'
import { at, center, contains, roughHeight, sub, type Laid } from './polygon.ts'
import { Stones } from './stones.ts'
import { tuning as t } from '../tuning.ts'
import { brush, cells, digRadius, ramRadius, slump, span, exposure, inside, makeGround, rockFace, sample } from './bed.ts'
import type { Point, Embedded } from './bed.ts'
import { fit, footprint, pavedAt, covered, pressFlat } from './paving.ts'
import { soil, wakeBank, launch, settle, cover, skim, refreshCaps, buriedLoose, extent, ground } from './soil.ts'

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
  const plants: (Point & { cuts: number, size: number })[] = []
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
    seed, plants, bed, buried, boulders, paving: [] as Laid[],
    soil: soil(),
    remainder: 0, biteSeed: seed >>> 0, randomState: state, green: 0,
    stack:[] as number[],
    get held(){return this.stack.at(-1)??null},
    physics, loose: physics.loose,
    ready: { spade: 0, rammer: 0, pick: 0, hammer: 0 },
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
  | { tool: 'billhook', clump: number }
  | { tool: 'spade', point: Point, from: Point, velocity?: Point, timeMs: number }
  | { tool: 'rammer', holdMs: number, point: Point, timeMs: number }
  | { tool: 'hands', target: 'loose' | 'paved', id: number }
  | { tool: 'hands', target: 'toss', from: Point, point: Point & { y: number } }
  | { tool: 'hands', target: 'pave', point: Point, angle?:number }
  | { tool: 'hands', target:'load'|'block' }
  | { tool: 'hands', target:'set', point:Point }
  | { tool: 'hands', target: 'drop'|'pile', point: Point }

// The original kind retains its root radius until the last cut.
export function plantScale(plant:{cuts:number,size:number}){
  const full=t.plants.find(p=>p.size===plant.size)?.cuts??1
  return plant.cuts ? plant.size*(0.28+0.72*plant.cuts/full) : 0
}

export function plantAt(road: Road, p: Point) {
  return road.plants.findIndex(a => a.cuts && (a.x - p.x) ** 2 + (a.z - p.z) ** 2 <= (a.size * t.rootRadius) ** 2)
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
    const {x,z,vertices,angle,reason,waste}=fit(road,order.point,order.angle)
    if(road.held===null || reason) return false
    pressFlat(road,vertices)
    const id=road.held
    let origin={x,z}
    if(waste.length){
      // Permanently remove the chips. Rebase the new polygon for lifting,
      // physical stacking and turning again about its new centre.
      const local=center(at(vertices.map(v=>sub(v,origin)),{x:0,z:0},-angle))
      origin=sub(vertices[0],at(local,{x:0,z:0},angle)[0])
      road.slabs.set(id,{vertices:local,height:road.slabs.get(id)!.height})
    }
    road.paving.push({...origin,vertices,angle,id})
    rebuild(road,origin)
    road.physics.changed(origin.z,t.slabMax+t.sandLimit)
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
    road.physics.changed(p.z,t.slabMax+t.sandLimit)
  } else if (buriedLoose(road,order.id) || !road.physics.take(order.id)) return false
  refreshCaps(road)
  road.stack.push(order.id)
  return true
}

export function apply(road: Road, order: Order, puffs?: Point[]): boolean {
  if (order.tool === 'hammer') return strike(road,order.timeMs,order.facing)
  if (order.tool === 'pick') {
    const b = road.boulders.find(b => b.first === order.first)
    if (!b || !Number.isFinite(order.timeMs) || order.timeMs < road.ready.pick) return false
    if (order.point && !Number.isFinite(order.point.x+order.point.y+order.point.z)) return false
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
  if (order.tool === 'billhook') {
    const plant = road.plants[order.clump]
    if (!plant?.cuts) return false
    plant.cuts--
    return true
  }

  const { tool, timeMs, point } = order
  if (!Number.isFinite(timeMs) || timeMs < road.ready[tool] ||
      (!inside(point) && !(tool==='spade' && Math.abs(point.x)<=extent && point.z>=-t.apron && point.z<=t.length+t.apron && cover(road,point)>0)) ||
      plantAt(road, point) >= 0) return false
  const ramming = tool === 'rammer'
  if (ramming && (!Number.isFinite(order.holdMs) || order.holdMs < 0)) return false
  if (!ramming && (!Number.isFinite(order.from.x) || !Number.isFinite(order.from.z))) return false
  if (!ramming && order.velocity && !(Math.hypot(order.velocity.x,order.velocity.z)<=t.speed*(1+t.pavingBoost)+1e-6)) return false
  const slab=pavedAt(road,point)
  const dirt = !ramming && (cover(road,point)>0 || (slab && covered(road,slab)))
  if (!dirt && (slab || sandAt(road,point) || blockAt(road,point) || stoneAt(road,point))) return false
  const hard = ramming && greenHit(road, order.holdMs)
  const radius = Math.max(t.cleanupReach, ramming ? ramRadius : digRadius)
  const nearby = (p: Point) => Math.abs(p.z - point.z) < radius + t.slabMax
  const roots = road.plants.filter(p => p.cuts && nearby(p))
  const rocks = road.buried.filter(nearby)
  const loose = road.loose.filter(nearby).map(footprint)
  const paving = road.paving.filter(nearby)
  const removed = !ramming ? skim(road,point,order.from,nextSeed(road.biteSeed)) : 0
  const blocked = (p:Point) => roots.some(a => (a.x - p.x) ** 2 + (a.z - p.z) ** 2 <= (a.size * t.rootRadius) ** 2) ||
    loose.some(covers => covers(p)) || blockAt(road,p) || sandAt(road,p) || paving.some(a=>contains(a.vertices,p))
  const { moved, volume } = dirt ? { moved:removed>0, volume:0 } : brush(road.bed, point, ramming ? hard ? t.greenPower : 1 : 0, rocks,
    p => cover(road,p)>0 || blocked(p), ramming ? point : order.from, nextSeed(road.biteSeed))
  const extra=finishPatches(road,point,ramming,blocked,puffs)
  if (!moved && !removed && !extra.count) return false
  road.physics.changed(point.z, radius)
  if (ramming) {
    road.ready.rammer = timeMs + (hard ? t.fastBeatMs : t.ramBeatMs)
    moveGreen(road)
  } else {
    road.biteSeed = nextSeed(road.biteSeed)
    road.ready.spade = timeMs + t.strokeMs
    launch(road,order.from,point,volume+removed+extra.volume,order.velocity)
    for (const s of rocks) if (exposure(road.bed, s)) {
      road.buried.splice(road.buried.indexOf(s), 1)
      road.physics.unearth(s)
    }
  }
  return true
}
