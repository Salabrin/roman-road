import { ground } from '../content.ts'
import type { Job } from '../content.ts'
import { tuning as t } from '../tuning.ts'
import { dug, firm, makeBed, ram, sample, scoop } from './bed.ts'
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

function newTile(random: () => number, tile: number) {
  const count = t.plantsMin + Math.floor(random() * (1 + t.plantsMax - t.plantsMin))
  const plants = scatter(random, count, t.plantMargin, t.plantGap).map(p => {
    const roll = random()
    const size = roll < t.smallChance ? 0 : roll < 1 - t.largeChance ? 1 : 2
    return { ...p, size: t.plants[size].size, cuts: Number(t.plants[size].cuts) }
  })
  const stones: Stone[] = scatter(random, t.slots, t.stoneMargin, t.stoneGap)
    .map((p, i) => ({ ...p, id: tile * t.slots + i, place: 'buried' }))
  return { ground, plants, stones, slots: Array<number | null>(t.slots).fill(null), bed: makeBed(random() * 2 * Math.PI) }
}

export function start(seed: number) {
  let state = seed >>> 0
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  return {
    seed,
    tiles: Array.from({ length: t.tiles }, (_, i) => newTile(random, i)),
    held: null as number | null,
    loose: [] as (Point & { id: number })[],
    ready: { spade: 0, rammer: 0 },
  }
}

export type Road = ReturnType<typeof start>
export type Tile = Road['tiles'][number]
export type Order =
  | { tool: 'billhook', tile: number, clump: number }
  | { tool: 'spade' | 'rammer', tile: number, point: Point, timeMs: number }
  | { tool: 'hands', target: 'exposed', tile: number, id: number }
  | { tool: 'hands', target: 'loose', id: number }
  | { tool: 'hands', target: 'drop', point: Point }
  | { tool: 'hands', target: 'slot', tile: number, index: number }

export function next(tile: Tile): Job {
  if (tile.plants.some(p => p.cuts > 0)) return 'clear'
  if (!dug(tile.bed) || tile.stones.length) return 'dig'
  if (!firm(tile.bed)) return 'ram'
  return tile.slots.includes(null) ? 'lay' : 'done'
}

export function finished(road: Road) {
  return road.tiles.filter(tile => next(tile) === 'done').length
}

const end = t.tiles * t.length
const horizontal = Math.sqrt(t.reach ** 2 - t.eye ** 2)

// Drops use world coordinates. Keep even a nudged stone within reach of a
// legal standing position, including the approaches at either end.
export function openGround(road: Road, p: Point) {
  const x = Math.abs(p.x), z = p.z
  if (!(Math.hypot(Math.max(0, x - t.walkX), Math.max(0, t.walkStart - z, z - end - t.walkPast)) <= horizontal)) return false
  // The only building footprints within horizontal reach of the walkable strip.
  if (x >= 5.4 && z >= 0.6 && z <= 4.6) return false
  if (z >= end + 1.55 && x >= 2.25 && x <= 5.15) return false
  if (z >= end + 2 && x >= 3.4) return false
  if (Math.abs(x - (t.width / 2 + 0.14)) < 0.1 && Math.abs(z - Math.round(z / t.length) * t.length) < 0.1 &&
      z >= -0.1 && z <= end + 0.1) return false
  if (x > t.width / 2 || z < 0 || z >= end) return true
  const tile = road.tiles[Math.floor(z / t.length)]
  return next(tile) === 'clear' && !tile.plants.some(plant => plant.cuts &&
    Math.hypot(plant.x - p.x, plant.z - z % t.length) < plant.size * 0.47)
}

function dropPoint(road: Road, point: Point) {
  if (!openGround(road, point)) return
  const free = (p: Point) => !road.loose.some(s =>
    Math.abs(p.x - s.x) < t.stoneWidth && Math.abs(p.z - s.z) < t.stoneLength)
  if (free(point)) return point
  for (let ring = 1; ring <= t.nudgeRings; ring++) {
    for (let i = 0; i < t.nudgeDirections; i++) {
      const angle = 2 * Math.PI * i / t.nudgeDirections
      const p = { x: point.x + ring * t.nudgeStep * Math.cos(angle), z: point.z + ring * t.nudgeStep * Math.sin(angle) }
      if (openGround(road, p) && free(p)) return p
    }
  }
}

function useHands(road: Road, order: Extract<Order, { tool: 'hands' }>) {
  if (order.target === 'drop') {
    if (road.held === null) return false
    const p = dropPoint(road, order.point)
    if (!p) return false
    road.loose.push({ id: road.held, x: p.x, z: p.z })
    road.held = null
    return true
  }
  if (order.target === 'slot') {
    const tile = road.tiles[order.tile]
    if (!tile || road.held === null || next(tile) !== 'lay' || tile.slots[order.index] !== null) return false
    tile.slots[order.index] = road.held
    road.held = null
    return true
  }
  if (road.held !== null) return false
  if (order.target === 'exposed') {
    const tile = road.tiles[order.tile]
    if (!tile || next(tile) !== 'dig') return false
    const i = tile.stones.findIndex(s => s.id === order.id && s.place === 'exposed')
    if (i < 0) return false
    tile.stones.splice(i, 1)
  } else {
    const i = road.loose.findIndex(s => s.id === order.id)
    if (i < 0) return false
    road.loose.splice(i, 1)
  }
  road.held = order.id
  return true
}

export function apply(road: Road, order: Order): boolean {
  if (order.tool === 'hands') return useHands(road, order)
  const tile = road.tiles[order.tile]
  if (!tile) return false
  if (order.tool === 'billhook') {
    const plant = tile.plants[order.clump]
    if (!plant?.cuts) return false
    plant.cuts--
    // A stone left on grass stays there when the grass becomes a trench.
    if (next(tile) === 'dig') {
      for (const stone of road.loose.slice()) {
        const z = stone.z - order.tile * t.length
        if (Math.abs(stone.x) > t.width / 2 || Math.floor(stone.z / t.length) !== order.tile) continue
        tile.stones.push({ ...stone, z, place: 'exposed' })
        road.loose.splice(road.loose.indexOf(stone), 1)
      }
    }
    return true
  }

  const { tool, timeMs, point } = order
  if (!Number.isFinite(timeMs) || timeMs < road.ready[tool]) return false
  if (tool === 'rammer') {
    if (next(tile) !== 'ram' || !ram(tile.bed, point)) return false
    road.ready.rammer = timeMs + t.strikeMs + t.recoveryMs
  } else {
    if (next(tile) !== 'dig' || !scoop(tile.bed, point)) return false
    road.ready.spade = timeMs + t.strokeMs
    for (const stone of tile.stones)
      if (stone.place === 'buried' && tile.bed.heights[sample(stone)] <= -t.uncoverDepth)
        stone.place = 'exposed'
  }
  return true
}
