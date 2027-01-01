import { tuning as t } from '../tuning.ts'
import { inside, patch, update, step, stride, cells } from './bed.ts'
import { cover, clearCover, soilIndex, squeeze } from './soil.ts'
import type { Point } from './bed.ts'
import type { Road } from './road.ts'
import type { Loose } from './stones.ts'

const w = t.paverWidth, d = t.paverLength
const eps = 1e-8

// Project the three half-axes of the tumbling box onto the road. Test
// both the rectangle normals and the normals of the projected edges.
export function footprint(s: Loose) {
  const { x, y, z, w } = s.rotation
  const axes = [
    [(0.5 - y*y - z*z) * t.stoneWidth, (x*z - w*y) * t.stoneWidth],
    [(x*y - w*z) * s.height, (y*z + w*x) * s.height],
    [(x*z + w*y) * t.stoneLength, (0.5 - x*x - y*y) * t.stoneLength],
  ]
  const normals = [[1, 0], [0, 1], ...axes.map(([a,b]) => [-b,a])].map(([a,b]) =>
    ({ a, b, r: axes.reduce((r, [u,v]) => r + Math.abs(a*u + b*v), 0) }))
  return (p: Point, rx = 0, rz = 0) => normals.every(({ a,b,r }) =>
    Math.abs((p.x - s.x)*a + (p.z - s.z)*b) <= r + rx*Math.abs(a) + rz*Math.abs(b))
}

export const pavedAt = (road: Road, p: Point) => road.paving.find(s =>
  Math.abs(s.x - p.x) <= w / 2 && Math.abs(s.z - p.z) <= d / 2)

function slide(road: Road, aim: Point) {
  const xs = [(w - t.width) / 2, (t.width - w) / 2], zs = [d / 2, t.length - d / 2]
  for (const s of road.paving) {
    if (Math.abs(s.x - aim.x) > w + t.snap || Math.abs(s.z - aim.z) > d + t.snap) continue
    xs.push(s.x, s.x - w, s.x + w)
    zs.push(s.z, s.z - d, s.z + d)
  }
  function nearest(v: number, options: number[]) {
    let best = v, gap = t.snap + eps
    for (const n of options) if (Math.abs(v - n) < gap) {
      best = n
      gap = Math.abs(v - n)
    }
    return best
  }
  return { x: nearest(aim.x, xs), z: nearest(aim.z, zs) }
}

function refusal(road: Road, p: Point, blockers:Point[]) {
  if (road.held !== null && road.physics.blows(road.held) < t.dressBlows) return 'rough'
  if (!(Math.abs(p.x) + w / 2 <= t.width / 2 + eps && p.z >= d / 2 - eps && p.z <= t.length - d / 2 + eps)) return 'edge'
  if (road.paving.some(s => Math.abs(s.x - p.x) < w - eps && Math.abs(s.z - p.z) < d - eps)) return 'overlap'
  if (road.plants.some(a => a.cuts && Math.hypot(Math.max(0, Math.abs(a.x - p.x) - w / 2),
    Math.max(0, Math.abs(a.z - p.z) - d / 2)) <= a.size * t.rootRadius)) return 'plant'
  if (road.loose.some(s => Math.abs(s.z - p.z) < d && footprint(s)(p, w / 2, d / 2))) return 'stone'
  const {ready,total,high,shallow} = readiness(road,p,blockers)
  if (high || ready < total*t.readyShare) return shallow ? 'shallow' : 'loose'
}

// Ignore separate clod-sized islands, never tall columns. Count diagonals
// as connected so a winding seam cannot masquerade as many specks.
export function readiness(road: Road, p: Point, blockers:Point[] = []) {
  let total=0, high=false, shallow=false, oldHigh=false
  const unready=new Set<number>(), tall:number[]=[], low=new Set<number>()
  let previous=0
  patch(p,w/2,d/2,(i,q)=>{
    total++
    const dirt=cover(road,q), gap=t.firmDepth-road.bed.depth[i]
    const h=Math.max(Math.abs(gap+dirt),Math.abs(road.bed.heights[i]+t.firmDepth+dirt))
    if (h>0.05+eps) oldHigh=true
    if (gap+dirt>eps || road.bed.firmness[i]<1) previous++
    if (h>t.bumpLimit+eps) {
      high=true
      tall.push(i)
    }
    if (Math.abs(gap)>eps || dirt>t.thinFilm+eps) low.add(i)
    if (low.has(i) || road.bed.firmness[i]<1 || h>t.bumpLimit+eps) unready.add(i)
  })
  const remaining:number[]=[]
  for (const seed of unready) {
    const group=[seed]
    unready.delete(seed)
    let left=cells[seed].x,right=left,first=cells[seed].z,last=first
    for (const i of group) {
      const {x,z}=cells[i]
      left=Math.min(left,x)
      right=Math.max(right,x)
      first=Math.min(first,z)
      last=Math.max(last,z)
      for(let row=-1;row<=1;row++) for(let col=-1;col<=1;col++){
        const j=i+row*stride+col
        if(unready.delete(j)) group.push(j)
      }
    }
    if(Math.max(right-left,last-first)+step>t.spotWidth+eps) remaining.push(...group)
  }
  const ready=total-remaining.length
  const rejected=ready<total*t.readyShare ? new Set([...tall,...remaining]) : tall
  for (const i of rejected) {
    blockers.push(cells[i])
    if(low.has(i)) shallow=true
  }
  return {ready,total,high,shallow,previousOK:!oldHigh && total-previous>=0.85*total}
}

export function pressFlat(road: Road, p: Point) {
  const bed = road.bed
  let displaced=0
  patch(p,w/2,d/2,(i,q) => {
    displaced+=cover(road,q)
    clearCover(road,soilIndex(q))
    bed.depth[i] = t.firmDepth
    bed.firmness[i] = 1
    bed.rim[i] = 0
    update(bed,i)
  })
  if(displaced) squeeze(road,p,displaced)
}

export function covered(road: Road, p: Point) {
  let dirty = false
  patch(p,w/2,d/2,(_,q) => { if (cover(road,q)) dirty = true })
  return dirty
}

export function fit(road: Road, aim: Point) {
  const point = slide(road, aim)
  const blockers:Point[]=[]
  return { ...point, blockers, reason: inside(aim) ? refusal(road, point,blockers) : 'edge' }
}

export const pavedLength = (road: Road) => road.paving.length * w * d / t.width

// Between consecutive side edges the covered longitudinal intervals
// are constant. Sweep every such band, including both verges and ends.
export function finished(road: Road) {
  if (pavedLength(road) < t.length * t.finishShare) return false
  const sorted = [...road.paving].sort((a, b) => a.z - b.z)
  const edges = [-t.width / 2, t.width / 2, ...sorted.flatMap(s => [s.x - w / 2, s.x + w / 2])].sort((a,b) => a-b)
  for (let i = 1; i < edges.length; i++) {
    if (edges[i] - edges[i - 1] < eps) continue
    const x = (edges[i] + edges[i - 1]) / 2
    let end = 0
    for (const s of sorted) if (Math.abs(s.x - x) < w / 2) {
      if (s.z - d / 2 - end > t.maxGap + eps) return false
      end = s.z + d / 2
    }
    if (t.length - end > t.maxGap + eps) return false
  }
  return true
}

export function walkingSpeed(road: Road, feet: Point, speed: number, elapsedMs: number) {
  const stone = pavedAt(road, feet)
  const target = stone && !covered(road,stone) ? t.speed * (1+t.pavingBoost) : t.speed
  const delta = t.speed*t.pavingBoost*elapsedMs/t.speedEaseMs
  return speed + Math.max(-delta, Math.min(delta, target-speed))
}
