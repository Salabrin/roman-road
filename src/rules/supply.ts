import { tuning as t } from '../tuning.ts'
import type { Tile } from './road.ts'
import type { Point } from './bed.ts'

export type Boulder = Point & {
  first: number, span: number, capacity: number, remaining: number, hits: number, nextStone: number
}

export function rockScale(b: Boulder) {
  return b.remaining ? 0.23 + 0.77 * b.remaining / b.capacity : 0
}

// Give each consecutive group its own shortfall plus a share of the
// road's surplus. The seam is within the four-tile look-ahead.
export function supply(tiles: Tile[], random: () => number) {
  const pick = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))
  const needed = tiles.length * t.slots
  const extra = pick(Math.ceil(needed * t.extraMin), Math.floor(needed * t.extraMax))
  for (const tile of tiles) tile.stones.length = pick(t.buriedMin, t.buriedMax)
  const rocks: Boulder[] = []
  let nextStone = needed
  for (let i = 0; i < t.outcrops; i++) {
    const first = Math.floor(i * tiles.length / t.outcrops)
    const end = Math.floor((i + 1) * tiles.length / t.outcrops)
    const span = end - first
    const surplus = Math.floor(end * extra / tiles.length) - Math.floor(first * extra / tiles.length)
    const capacity = tiles.slice(first, end).reduce((n, tile) => n + t.slots - tile.stones.length, surplus)
    // Near a tile boundary on either verge, between the mid-tile heaps.
    const left = (random() < 0.5) === (i % 2 === 1)
    const x = left ? t.heapX - t.heapClearance - random() * t.shoulderSpread
      : t.boulderX + (2 * random() - 1) * t.shoulderSpread
    const seam = pick(t.lookAhead - 1, t.lookAhead)
    const z = (first + seam) * t.length + (2 * random() - 1) * t.boundarySpread
    rocks.push({ first, span, x, z, capacity, remaining: capacity, hits: 0, nextStone })
    nextStone += capacity
  }
  return rocks
}

// Project a walking step onto the outside of a shrinking rock. The longest
// step is shorter than even the last stump's radius.
export function outsideRocks(p: Point, rocks: Boulder[]) {
  for (const b of rocks) {
    const dx = p.x - b.x, dz = p.z - b.z
    const d = Math.hypot(dx, dz), r = t.boulderRadius * rockScale(b) + t.playerRadius
    if (d >= r) continue
    const x = b.x + (d ? dx / d : -Math.sign(b.x)) * r
    p.x = Math.max(-t.walkX, Math.min(t.walkX, x))
    // At the map edge slide along the circle rather than clipping through.
    p.z = b.z + Math.sign(dz || 1) * Math.sqrt(Math.max(0, r ** 2 - (p.x - b.x) ** 2))
  }
}
