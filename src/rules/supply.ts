import { tuning as t } from '../tuning.ts'
import { areaOf, layers, rawBlock, type RawBlock } from './polygon.ts'
import type { Point } from './bed.ts'

export type Boulder = Point & {
  first: number, capacity: number, remaining: number, hits: number, nextStone: number, source:number, seams:number
}

export function rockScale(b: Boulder) {
  return b.remaining ? 0.23 + 0.77 * b.remaining / b.capacity : 0
}

// Budget the direct route from outcrops alone. Found stone is a bonus.
export function supply(buried: Point[], random: () => number, seed:number, raw:Map<number,RawBlock>) {
  const margin=t.extraMin+random()*(t.extraMax-t.extraMin)
  const rocks: Boulder[] = []
  let nextStone = buried.length
  for (let first = 0; first < t.outcrops; first++) {
    const target=t.width*t.gateDistance/t.outcrops*(1+margin)
    // Keep the old sequence of fractures and the same per-outcrop budget.
    // Pair consecutive seams. Pad an odd last seam from a separate stream
    // so the next outcrop and the scattered finds retain their original IDs.
    let area=0,seams=0,capacity=0
    while(area<target){
      const pieces=[]
      for(let j=0;j<t.seamsPerBlock;j++){
        const id=area<target?nextStone+seams++:-(nextStone+seams+1)
        const seam=layers(seed,id)
        pieces.push(...seam)
        area+=seam.reduce((sum,s)=>sum+areaOf(s.vertices),0)
      }
      const id=nextStone+capacity++
      raw.set(id,rawBlock(seed,id,pieces))
    }
    const x=8+random()*t.shoulderSpread
    const z=6+first*24-random()*t.boundarySpread
    rocks.push({ first, x, z, capacity, remaining: capacity, hits: 0, source:nextStone, seams, nextStone })
    nextStone += seams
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
