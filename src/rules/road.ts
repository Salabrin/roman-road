import { Stones } from './stones.ts'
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
  return { ground, plants, stones, blocked: false, slots: Array<number | null>(t.slots).fill(null), bed: makeBed(random() * 2 * Math.PI) }
}

export function start(seed: number) {
  let state = seed >>> 0
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const physics = new Stones()
  return {
    seed,
    tiles: Array.from({ length: t.tiles }, (_, i) => newTile(random, i)),
    held: null as number | null,
    physics, loose: physics.loose,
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
  | { tool: 'hands', target: 'drop', point: Point & { y: number } }
  | { tool: 'hands', target: 'slot', tile: number, index: number }

export function next(tile: Tile): Job {
  if (tile.plants.some(p => p.cuts > 0)) return 'clear'
  if (!dug(tile.bed) || tile.stones.length || tile.blocked) return 'dig'
  if (!firm(tile.bed)) return 'ram'
  return tile.slots.includes(null) ? 'lay' : 'done'
}

export function finished(road: Road) {
  return road.tiles.filter(tile => next(tile) === 'done').length
}

function occupancy(road: Road) {
  for (const tile of road.tiles) tile.blocked = false
  for (const stone of road.loose) {
    if (Math.abs(stone.x) >= t.width / 2 || stone.y >= t.stoneHeight / 2) continue
    const tile = road.tiles[Math.floor(stone.z / t.length)]
    if (tile && tile.slots.includes(null)) tile.blocked = true
  }
}

export function advance(road: Road, elapsedMs: number) {
  if (road.physics.advance(road.tiles, elapsedMs)) occupancy(road)
}

function useHands(road: Road, order: Extract<Order, { tool: 'hands' }>) {
  if (order.target === 'drop') {
    if (road.held === null || !road.physics.drop(road.held, order.point)) return false
    road.held = null
    return true
  }
  if (order.target === 'slot') {
    const tile = road.tiles[order.tile]
    if (!tile || road.held === null || next(tile) !== 'lay' || tile.slots[order.index] !== null) return false
    tile.slots[order.index] = road.held
    road.physics.changed(order.tile)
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
    road.physics.changed(order.tile)
  } else {
    if (!road.physics.take(order.id)) return false
    occupancy(road)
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
    if (next(tile) === 'dig') road.physics.changed(order.tile)
    return true
  }

  const { tool, timeMs, point } = order
  if (!Number.isFinite(timeMs) || timeMs < road.ready[tool]) return false
  if (tool === 'rammer') {
    if (next(tile) !== 'ram' || !ram(tile.bed, point)) return false
    road.ready.rammer = timeMs + t.ramBeatMs
  } else {
    if (next(tile) !== 'dig' || !scoop(tile.bed, point)) return false
    road.ready.spade = timeMs + t.strokeMs
    for (const stone of tile.stones)
      if (stone.place === 'buried' && tile.bed.heights[sample(stone)] <= -t.uncoverDepth)
        stone.place = 'exposed'
  }
  road.physics.changed(order.tile)
  return true
}
