import { tuning as t } from '../tuning.ts'
import type { Point } from './bed.ts'

export type Boulder = Point & {
  first: number, capacity: number, remaining: number, hits: number, nextStone: number
}

export function rockScale(b: Boulder) {
  return b.remaining ? 0.23 + 0.77 * b.remaining / b.capacity : 0
}

// Count material by distance only at generation. Each rock covers its
// catchment's shortfall and is reachable within lookAhead of its start.
export function supply(buried: Point[], random: () => number) {
  const needed = t.width * t.length / (t.paverWidth * t.paverLength)
  const min = Math.ceil(needed * t.extraMin)
  const extra = min + Math.floor(random() * (1 + Math.floor(needed * t.extraMax) - min))
  const rocks: Boulder[] = []
  let nextStone = buried.length
  for (let first = 0; first < t.outcrops; first++) {
    const from = t.length * first / t.outcrops, to = t.length * (first + 1) / t.outcrops
    const target = (i: number) => Math.round(i * (needed + extra) / t.outcrops)
    const capacity = target(first + 1) - target(first)
      - buried.filter(s => s.z >= from && s.z < to).length
    const left = random() < 0.5
    const x = left ? t.heapX - t.heapClearance - random() * t.shoulderSpread
      : t.boulderX + (2 * random() - 1) * t.shoulderSpread
    const z = Math.floor((from + t.lookAhead) / t.heapSpacing) * t.heapSpacing - random() * t.boundarySpread
    rocks.push({ first, x, z, capacity, remaining: capacity, hits: 0, nextStone })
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
