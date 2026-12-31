import { tuning as t } from '../tuning.ts'
import type { Tile } from './road.ts'
import type { Point } from './bed.ts'

export type Boulder = Point & {
  first: number, span: number, capacity: number, remaining: number, hits: number, nextStone: number
}

export function rockScale(b: Boulder) {
  return b.remaining ? 0.4 + 0.6 * b.remaining / b.capacity : 0
}

// Give each consecutive group its own shortfall plus a share of the
// road's surplus. Even a run of two-stone trenches can be paved locally.
export function supply(tiles: Tile[], random: () => number) {
  const pick = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))
  const needed = tiles.length * t.slots
  const extra = pick(Math.ceil(needed * t.extraMin), Math.floor(needed * t.extraMax))
  for (const tile of tiles) tile.stones.length = pick(t.buriedMin, t.buriedMax)
  const rocks: Boulder[] = []
  let nextStone = needed
  for (let first = 0; first < tiles.length;) {
    const left = tiles.length - first
    const span = left <= t.groupMax ? left : left === t.groupMax + 1 ? t.groupMin : pick(t.groupMin, t.groupMax)
    const end = first + span
    const surplus = Math.floor(end * extra / tiles.length) - Math.floor(first * extra / tiles.length)
    const capacity = tiles.slice(first, end).reduce((n, tile) => n + t.slots - tile.stones.length, surplus)
    // Near a tile boundary on either verge, between the mid-tile heaps.
    const x = (random() < 0.5 ? -1 : 1) * (t.boulderX + (2 * random() - 1) * t.shoulderSpread)
    const z = (first + pick(1, span - 1)) * t.length + (2 * random() - 1) * t.boundarySpread
    rocks.push({ first, span, x, z, capacity, remaining: capacity, hits: 0, nextStone })
    nextStone += capacity
    first = end
  }
  return rocks
}
