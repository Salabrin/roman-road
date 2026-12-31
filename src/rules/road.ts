import { ground, jobs } from '../content.ts'
import type { Job } from '../content.ts'
import { tuning as t } from '../tuning.ts'
import { dug, firm, makeBed, ram, sample, scoop } from './bed.ts'
import type { Point } from './bed.ts'

type Stone = Point & { place: 'buried' | 'exposed' | 'carried' | 'pile' | 'held' | number }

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

function newTile(random: () => number) {
  const count = t.plantsMin + Math.floor(random() * (1 + t.plantsMax - t.plantsMin))
  const plants = scatter(random, count, t.plantMargin, t.plantGap).map(p => {
    const roll = random()
    const size = roll < t.smallChance ? 0 : roll < 1 - t.largeChance ? 1 : 2
    return { ...p, size: t.plants[size].size, cuts: Number(t.plants[size].cuts) }
  })
  const stones: Stone[] = scatter(random, t.slots, t.stoneMargin, t.stoneGap)
    .map(p => ({ ...p, place: 'buried' }))
  return { ground, plants, stones, bed: makeBed(random() * 2 * Math.PI) }
}

export function start(seed: number) {
  let state = seed >>> 0
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  return {
    seed,
    tiles: Array.from({ length: t.tiles }, () => newTile(random)),
    held: null as { tile: number, index: number } | null,
  }
}

export type Road = ReturnType<typeof start>
export type Tile = Road['tiles'][number]
export type Order = { tile: number } & (
  | { tool: 'billhook', clump: number }
  | { tool: 'spade', point: Point, elapsedMs: number }
  | { tool: 'rammer', point: Point }
  | { tool: 'hands', target: 'exposed' | 'drop' | 'pile' | 'slot', index: number }
)

export function next(tile: Tile): Job {
  if (tile.plants.some(p => p.cuts > 0)) return 'clear'
  if (!dug(tile.bed) || tile.stones.some(s => s.place === 'buried' || s.place === 'exposed' || s.place === 'carried')) return 'dig'
  if (!firm(tile.bed)) return 'ram'
  return tile.stones.every(s => typeof s.place === 'number') ? 'done' : 'lay'
}

export function finished(road: Road) {
  return road.tiles.filter(tile => next(tile) === 'done').length
}

export function apply(road: Road, order: Order): boolean {
  const tile = road.tiles[order.tile]
  if (!tile) return false
  const lift = order.tool === 'hands' && (order.target === 'exposed' || order.target === 'drop')
  if (next(tile) !== (lift ? 'dig' : jobs[order.tool])) return false

  switch (order.tool) {
    case 'billhook': {
      const plant = tile.plants[order.clump]
      if (!plant?.cuts) return false
      plant.cuts--
      break
    }
    case 'spade':
      if (!scoop(tile.bed, order.point, order.elapsedMs)) return false
      for (const stone of tile.stones)
        if (stone.place === 'buried' && tile.bed.heights[sample(stone)] <= -t.uncoverDepth)
          stone.place = 'exposed'
      break
    case 'rammer':
      return ram(tile.bed, order.point)
    case 'hands': {
      const { target, index } = order
      if (!Number.isInteger(index) || index < 0 || index >= t.slots) return false
      if (target === 'drop') {
        if (road.held?.tile !== order.tile || road.held.index !== index || tile.stones[index].place !== 'carried') return false
        tile.stones[index].place = 'pile'
        road.held = null
      } else if (target === 'slot') {
        if (road.held?.tile !== order.tile || tile.stones.some(s => s.place === index)) return false
        tile.stones[road.held.index].place = index
        road.held = null
      } else {
        const stone = tile.stones[index]
        if (road.held || stone.place !== target) return false
        stone.place = target === 'exposed' ? 'carried' : 'held'
        road.held = { tile: order.tile, index }
      }
      break
    }
  }
  return true
}
