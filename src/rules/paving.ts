import { tuning as t } from '../tuning.ts'
import { inside, patch } from './bed.ts'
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
    [(x*y - w*z) * t.stoneHeight, (y*z + w*x) * t.stoneHeight],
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

function refusal(road: Road, p: Point) {
  if (!(Math.abs(p.x) + w / 2 <= t.width / 2 + eps && p.z >= d / 2 - eps && p.z <= t.length - d / 2 + eps)) return 'edge'
  if (road.paving.some(s => Math.abs(s.x - p.x) < w - eps && Math.abs(s.z - p.z) < d - eps)) return 'overlap'
  if (road.plants.some(a => a.cuts && Math.hypot(Math.max(0, Math.abs(a.x - p.x) - w / 2),
    Math.max(0, Math.abs(a.z - p.z) - d / 2)) <= a.size * t.rootRadius)) return 'plant'
  if (road.loose.some(s => Math.abs(s.z - p.z) < d && footprint(s)(p, w / 2, d / 2))) return 'stone'
  let shallow = 0, loose = 0
  patch(p, w / 2, d / 2, i => {
    if (road.bed.depth[i] < t.firmDepth) shallow++
    else if (road.bed.firmness[i] < 1) loose++
  })
  if (shallow + loose > t.straySamples) return shallow ? 'shallow' : 'loose'
}

export function fit(road: Road, aim: Point) {
  const point = slide(road, aim)
  return { ...point, reason: inside(aim) ? refusal(road, point) : 'edge' }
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
  const target = pavedAt(road, feet) ? t.speed * (1+t.pavingBoost) : t.speed
  const delta = t.speed*t.pavingBoost*elapsedMs/t.speedEaseMs
  return speed + Math.max(-delta, Math.min(delta, target-speed))
}
