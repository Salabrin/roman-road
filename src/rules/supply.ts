import { tuning as t } from '../tuning.ts'
import { areaOf, layers } from './polygon.ts'
import type { Point } from './bed.ts'

export type Boulder = Point & {
  first: number, capacity: number, remaining: number, hits: number, nextStone: number
}

export function rockScale(b: Boulder) {
  return b.remaining ? 0.23 + 0.77 * b.remaining / b.capacity : 0
}

// Budget the direct route from outcrops alone. Found stone is a bonus.
export function supply(buried: Point[], random: () => number, seed:number) {
  const margin=t.extraMin+random()*(t.extraMax-t.extraMin)
  const yieldOf=(id:number)=>layers(seed,id).reduce((sum,s)=>sum+areaOf(s.vertices),0)
  const rocks: Boulder[] = []
  let nextStone = buried.length
  for (let first = 0; first < t.outcrops; first++) {
    const target=t.width*t.gateDistance/t.outcrops*(1+margin)
    let area=0,capacity=0
    while(area<target) area+=yieldOf(nextStone+capacity++)
    const x=8+random()*t.shoulderSpread
    const z=6+first*24-random()*t.boundarySpread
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
