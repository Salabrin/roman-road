import { supply } from './supply.ts'
import { Stones } from './stones.ts'
import { ground } from '../content.ts'
import { tuning as t } from '../tuning.ts'
import { cells, places, placeAt, dug, finishDig, finishRam, firm, makeGround, measure, ram, sample, scoop } from './bed.ts'
import type { Point } from './bed.ts'

type Stone = Point & { id: number, place: 'buried' | 'exposed' }

export function scatter(random: () => number, count: number, margin: number, gap: number) {
  const spots: Point[] = []
  for (let attempt = 0; spots.length < count && attempt < t.scatterAttempts; attempt++) {
    const x = (random() - 0.5) * (t.width - 2 * margin)
    const z = margin + random() * (t.length - 2 * margin)
    if (spots.every(p => Math.hypot(x - p.x, z - p.z) >= gap)) spots.push({ x, z })
  }
  if (spots.length < count) throw new RangeError('Scatter attempt limit reached for ' + count + ' spots')
  return spots
}

function newTile(random: () => number, tile: number, bed: ReturnType<typeof makeGround>) {
  const count = t.plantsMin + Math.floor(random() * (1 + t.plantsMax - t.plantsMin))
  const plants = scatter(random, count, t.plantMargin, t.plantGap).map(p => {
    const roll = random()
    const size = roll < t.smallChance ? 0 : roll < 1 - t.largeChance ? 1 : 2
    return { ...p, size: t.plants[size].size, cuts: Number(t.plants[size].cuts) }
  })
  const stones: Stone[] = scatter(random, t.slots, t.stoneMargin, t.stoneGap)
    .map((p, i) => ({ ...p, id: tile * t.slots + i, place: 'buried' }))
  return { ground, plants, stones, revision: 0, pendingRam: false, slots: Array<number | null>(t.slots).fill(null), bed: bed(tile, random() * 2 * Math.PI) }
}

const nextSeed = (state: number) => (Math.imul(1664525, state) + 1013904223) >>> 0

export function start(seed: number) {
  let state = seed >>> 0
  function random() {
    state = nextSeed(state)
    return state / 4294967296
  }
  const physics = new Stones()
  const groundGrid = makeGround()
  const tiles = Array.from({ length: t.tiles }, (_, i) => newTile(random, i, groundGrid))
  const boulders = supply(tiles, random)
  for (const b of boulders) physics.rock(b)
  const road = {
    seed, tiles, boulders,
    randomState: state,
    green: 0,
    held: null as number | null,
    physics, loose: physics.loose,
    ready: { spade: 0, rammer: 0, pick: 0 },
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
export type Tile = Road['tiles'][number]
export type Order =
  | { tool: 'pick', first: number, timeMs: number }
  | { tool: 'billhook', tile: number, clump: number }
  | { tool: 'spade', tile: number, point: Point, timeMs: number }
  | { tool: 'rammer', holdMs: number, tile: number, point: Point, timeMs: number }
  | { tool: 'hands', target: 'exposed', tile: number, id: number }
  | { tool: 'hands', target: 'loose', id: number }
  | { tool: 'hands', target: 'toss', from: Point, point: Point & { y: number } }
  | { tool: 'hands', target: 'slot', tile: number, index: number }

export function readings(tile: Tile) {
  return [tile.plants.every(p => !p.cuts), dug(tile.bed), firm(tile.bed), !tile.slots.includes(null)]
}

export function finished(road: Road) {
  return road.tiles.filter(tile => !tile.slots.includes(null)).length
}

export function plantAt(tile: Tile, p: Point) {
  return tile.plants.findIndex(a => a.cuts && (a.x - p.x) ** 2 + (a.z - p.z) ** 2 <= (a.size * t.rootRadius) ** 2)
}

function covers(p: Point, x: number, z: number) {
  return Math.abs(x - p.x) <= t.stoneWidth / 2 && Math.abs(z - p.z) <= t.stoneLength / 2
}

// Only inspect stones close to this tile when masking an entire brush.
function blockers(road: Road, id: number) {
  const offset = id * t.length
  const exposed = road.tiles[id].stones.filter(s => s.place === 'exposed')
  const loose = road.loose.filter(s => Math.abs(s.x) < t.width / 2 + t.stoneWidth &&
    s.z >= offset - t.stoneLength && s.z <= offset + t.length + t.stoneLength)
  return (p: Point) => exposed.find(s => covers(p, s.x, s.z)) ?? loose.find(s => covers(p, s.x, s.z - offset))
}

export function stoneAt(road: Road, id: number, p: Point) {
  return blockers(road, id)(p)
}

export function level(tile: Tile, index: number) {
  return places[index].every(i => tile.bed.soil[i] <= -t.depth && tile.bed.firmness[i] === 1)
}

export function readyPlace(road: Road, id: number, index: number) {
  const tile = road.tiles[id]
  if (!tile || tile.slots[index] !== null || !level(tile, index)) return false
  const blocked = blockers(road, id)
  return places[index].every(i => plantAt(tile, cells[i]) < 0 && !blocked(cells[i]))
}

function changed(road: Road, id: number) {
  road.tiles[id].revision++
  road.physics.changed(id)
}

// Refresh the other owner of a changed edge, even when the change came
// from threshold cleanup or lifting an obstruction after the stroke.
function tidy(road: Road, id: number, worked = false) {
  const tile = road.tiles[id], bed = tile.bed
  const before = bed.removed, firmBefore = bed.firm
  if (worked) {
    measure(bed)
    if (bed.firm > firmBefore) tile.pendingRam = true
    if (bed.removed > before) tile.pendingRam = false
  }
  const roots = (i: number) => plantAt(tile, cells[i]) >= 0
  const covered = blockers(road, id)
  if (finishDig(bed, i => roots(i) || !!covered(cells[i]))) measure(bed)
  for (const stone of tile.stones)
    if (bed.soil[sample(stone)] <= -t.uncoverDepth) stone.place = 'exposed'
  if (tile.pendingRam) {
    const blocked = blockers(road, id)
    if (finishRam(bed, i => roots(i) || !!blocked(cells[i]))) measure(bed)
    tile.pendingRam = !firm(bed) && bed.firm >= cells.length * t.firmFraction
  }
  if (before !== bed.removed) road.physics.heap(id, bed.removed)
  if (worked || before !== bed.removed || firmBefore !== bed.firm) changed(road, id)
  const { nearChanged, farChanged } = bed
  bed.nearChanged = bed.farChanged = false
  if (nearChanged && id > 0) tidy(road, id - 1, true)
  if (farChanged && id + 1 < road.tiles.length) tidy(road, id + 1, true)
}

export function advance(road: Road, elapsedMs: number) {
  // A rolling stone can uncover a protected sample mid-frame. Resolve
  // cleanup on the same fixed physics tick regardless of frame batching.
  const pending: number[] = []
  for (const [id, { bed, pendingRam }] of road.tiles.entries()) {
    if ((!dug(bed) && bed.dug >= cells.length * t.dugFraction) || pendingRam) pending.push(id)
  }
  road.physics.advance(road.tiles, elapsedMs, pending.length ? () => {
    for (const id of pending) tidy(road, id)
  } : undefined)
}

function useHands(road: Road, order: Extract<Order, { tool: 'hands' }>) {
  if (order.target === 'toss') {
    if (road.held === null || !road.physics.toss(road.held, order.from, order.point)) return false
    road.held = null
    return true
  }
  if (order.target === 'slot') {
    const tile = road.tiles[order.tile]
    if (!tile || road.held === null || !readyPlace(road, order.tile, order.index)) return false
    tile.slots[order.index] = road.held
    changed(road, order.tile)
    road.held = null
    return true
  }
  if (road.held !== null) return false
  if (order.target === 'exposed') {
    const tile = road.tiles[order.tile]
    if (!tile) return false
    const i = tile.stones.findIndex(s => s.id === order.id && s.place === 'exposed')
    if (i < 0) return false
    tile.stones.splice(i, 1)
    tidy(road, order.tile)
    changed(road, order.tile)
  } else {
    const stone = road.loose.find(s => s.id === order.id)
    if (!stone || !road.physics.take(order.id)) return false
    const near = Math.floor(stone.z / t.length)
    for (let i = near - 1; i <= near + 1; i++) if (road.tiles[i]) tidy(road, i)
  }
  road.held = order.id
  return true
}

export function apply(road: Road, order: Order): boolean {
  if (order.tool === 'pick') {
    const b = road.boulders.find(b => b.first === order.first)
    if (!b || !Number.isFinite(order.timeMs) || order.timeMs < road.ready.pick) return false
    road.ready.pick = order.timeMs + t.pickMs
    if (++b.hits === t.chipsPerStone) {
      b.hits = 0
      b.remaining--
      road.physics.rock(b)
      road.physics.shed(b, b.nextStone++)
      if (!b.remaining) road.boulders.splice(road.boulders.indexOf(b), 1)
    }
    return true
  }
  if (order.tool === 'hands') return useHands(road, order)
  const tile = road.tiles[order.tile]
  if (!tile) return false
  if (order.tool === 'billhook') {
    const plant = tile.plants[order.clump]
    if (!plant?.cuts) return false
    plant.cuts--
    tidy(road, order.tile)
    changed(road, order.tile)
    return true
  }

  const { tool, timeMs, point } = order
  if (!Number.isFinite(timeMs) || timeMs < road.ready[tool]) return false
  if (!(Math.abs(point.x) <= t.width / 2 && point.z >= 0 && point.z <= t.length) ||
      tile.slots[placeAt(point)] !== null || plantAt(tile, point) >= 0) return false
  const ramming = tool === 'rammer'
  if (ramming && (stoneAt(road, order.tile, point) || !Number.isFinite(order.holdMs) || order.holdMs < 0)) return false
  const hard = ramming && greenHit(road, order.holdMs)
  const radius = ramming ? t.ramRadius : t.digRadius
  const first = point.z < radius && order.tile > 0 ? order.tile - 1 : order.tile
  const last = point.z > t.length - radius && order.tile + 1 < road.tiles.length ? order.tile + 1 : order.tile
  const worked: number[] = []
  for (let id = first; id <= last; id++) {
    const target = road.tiles[id]
    const local = { x: point.x, z: point.z + (order.tile - id) * t.length }
    const roots = (i: number) => plantAt(target, cells[i]) >= 0
    const blocked = blockers(road, id)
    const moved = ramming
      ? ram(target.bed, local, id !== first, hard ? t.greenPower : 1, i => roots(i) || !!blocked(cells[i]))
      : scoop(target.bed, local, id !== first, road.tiles[0].bed.phase, roots)
    if (moved) worked.push(id)
  }
  if (!worked.length) return false
  for (const id of worked) tidy(road, id, true)
  if (ramming) {
    road.ready.rammer = timeMs + (hard ? t.fastBeatMs : t.ramBeatMs)
    moveGreen(road)
  } else road.ready.spade = timeMs + t.strokeMs
  return true
}
