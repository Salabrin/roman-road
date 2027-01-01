import { finishPatches } from './cleanup.ts'
import { supply } from './supply.ts'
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
  const physics = new Stones()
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
      const y = -t.stoneHeight / 2 - t.coverMin - random() * (t.coverMax - t.coverMin)
      buried.push({ ...p, id: buried.length, y, tilt: (2 * random() - 1) * t.maxTilt, exposure: 0 })
    }
  }
  const boulders = supply(buried, random)
  for (const b of boulders) physics.rock(b)
  const road = {
    seed, plants, bed, buried, boulders, paving: [] as (Point & { id: number })[],
    soil: soil(),
    remainder: 0, biteSeed: seed >>> 0, randomState: state, green: 0, held: null as number | null,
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
  | { tool: 'hammer', id: number, timeMs: number }
  | { tool: 'pick', first: number, timeMs: number, point?: Point & { y: number } }
  | { tool: 'billhook', clump: number }
  | { tool: 'spade', point: Point, from: Point, velocity?: Point, timeMs: number }
  | { tool: 'rammer', holdMs: number, point: Point, timeMs: number }
  | { tool: 'hands', target: 'loose' | 'paved', id: number }
  | { tool: 'hands', target: 'toss', from: Point, point: Point & { y: number } }
  | { tool: 'hands', target: 'pave', point: Point }
  | { tool: 'hands', target: 'drop', point: Point }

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
  slump(road.bed, p => cover(road,p)>0 || plantAt(road,p) >= 0 || !!pavedAt(road,p) ||
    road.buried.some(s => rockFace(s,p)) || loose.some(covers => covers(p)))
  const dirty = new Set<number>()
  for (const i of road.bed.active) dirty.add(Math.floor(cells[i].z/span))
  for (const id of dirty) road.physics.changed((id+0.5)*span,span/2)
}

function useHands(road: Road, order: Extract<Order, { tool: 'hands' }>) {
  if (order.target === 'drop') {
    const {point:p}=order
    if (road.held===null || !(Math.abs(p.x)<=t.walkX && p.z>=t.walkStart && p.z<=t.length+t.walkPast)) return false
    road.physics.putDown(road.held,p,ground(road,p)+cover(road,p))
    road.held=null
    return true
  }
  if (order.target === 'toss') {
    if (road.held === null || !road.physics.toss(road.held, order.from, order.point, ground(road,order.from)+cover(road,order.from))) return false
    road.held = null
    return true
  }
  if (order.target === 'pave') {
    const { x, z, reason } = fit(road, order.point)
    if (road.held === null || reason) return false
    pressFlat(road,{x,z})
    road.paving.push({ x, z, id: road.held })
    road.physics.changed(z, t.paverLength / 2)
    road.held = null
    return true
  }
  if (road.held !== null) return false
  if (order.target === 'paved') {
    const i = road.paving.findIndex(p => p.id === order.id)
    if (i < 0 || covered(road,road.paving[i])) return false
    const [p] = road.paving.splice(i, 1)
    road.physics.changed(p.z, t.paverLength / 2)
  } else if (buriedLoose(road,order.id) || !road.physics.take(order.id)) return false
  refreshCaps(road)
  road.held = order.id
  return true
}

export function apply(road: Road, order: Order, puffs?: Point[]): boolean {
  if (order.tool === 'hammer') {
    if (road.held !== null || !Number.isFinite(order.timeMs) || order.timeMs < road.ready.hammer ||
        buriedLoose(road,order.id) || !road.physics.dress(order.id)) return false
    road.ready.hammer = order.timeMs + t.hammerMs
    refreshCaps(road)
    return true
  }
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
  if (!dirt && (slab || stoneAt(road,point))) return false
  const hard = ramming && greenHit(road, order.holdMs)
  const radius = Math.max(t.cleanupReach, ramming ? ramRadius : digRadius)
  const nearby = (p: Point) => Math.abs(p.z - point.z) < radius + t.paverLength / 2
  const roots = road.plants.filter(p => p.cuts && nearby(p))
  const rocks = road.buried.filter(nearby)
  const loose = road.loose.filter(nearby).map(footprint)
  const paving = road.paving.filter(nearby)
  const removed = !ramming ? skim(road,point,order.from,nextSeed(road.biteSeed)) : 0
  const blocked = (p:Point) => roots.some(a => (a.x - p.x) ** 2 + (a.z - p.z) ** 2 <= (a.size * t.rootRadius) ** 2) ||
    loose.some(covers => covers(p)) || paving.some(a =>
      Math.abs(a.x - p.x) <= t.paverWidth / 2 && Math.abs(a.z - p.z) <= t.paverLength / 2)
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
