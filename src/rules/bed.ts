import { tuning as t } from '../tuning.ts'

export type Point = { x: number, z: number }
export type Embedded = Point & { id: number, y: number, tilt: number, exposure: number }
export const stride = t.across + 1
export const step = t.width / t.across
export const xAt = (column: number) => column * step - t.width / 2
export const zAt = (row: number) => row * step
export const inside = (p: Point) => Math.abs(p.x) <= t.width / 2 && p.z >= 0 && p.z <= t.length
export const sample = (p: Point) => Math.round(p.z / step) * stride + Math.round((p.x + t.width / 2) / step)
export const cells = Array.from({ length: stride * (t.along + 1) }, (_, i) => ({
  x: xAt(i % stride), z: zAt(Math.floor(i / stride)),
}))

// Spatial cache boundaries only. Neighbouring meshes and heightfields
// read the same row of samples, including the normals on each side.
export const rows = 64
export const span = step * rows
export const heapIndex = (z: number) => Math.max(0, Math.min(t.length / t.heapSpacing - 1, Math.floor(z / t.heapSpacing)))
export const heapZ = (i: number) => (i + 0.5) * t.heapSpacing
export const heapScale = (volume: number) => Math.cbrt(volume / (t.width * t.heapSpacing * t.firmDepth))

export function makeGround(phase: number) {
  const relief = Float64Array.from(cells, ({ x, z }) => t.looseRelief *
    (0.5 + 0.22 * Math.sin(11*x + 5*z + phase + Math.cos(8*z)) +
      0.18 * Math.cos(14*z - 6*x - phase + Math.sin(7*x)) + 0.1 * Math.sin(887*x + 111*z*z)))
  return {
    relief, heights: Float64Array.from(relief), depth: new Float64Array(cells.length),
    firmness: new Float64Array(cells.length), revisions: new Uint32Array(t.along / rows),
  }
}
export type Bed = ReturnType<typeof makeGround>

export function patch(p: Point, w: number, d: number, visit: (i: number, q: Point) => void) {
  const left = Math.max(0, Math.ceil((p.x + t.width / 2 - w) / step - 1e-8))
  const right = Math.min(t.across, Math.floor((p.x + t.width / 2 + w) / step + 1e-8))
  const last = Math.min(t.along, Math.floor((p.z + d) / step + 1e-8))
  for (let row = Math.max(0, Math.ceil((p.z - d) / step - 1e-8)); row <= last; row++)
    for (let col = left; col <= right; col++) {
      const i = row * stride + col
      visit(i, cells[i])
    }
}

// Vertical intersection with a box tilted about Z. The cut removes the
// cover, skips the solid rock, then stops at the untouched soil beneath.
export function rockFace(s: Embedded, p: Point) {
  if (Math.abs(p.z - s.z) > t.stoneLength / 2) return
  const dx = p.x - s.x, cos = Math.cos(s.tilt), sin = Math.sin(s.tilt)
  const mid = s.y + dx * sin / cos, half = t.stoneHeight / (2 * cos)
  let top = mid + half, bottom = mid - half
  if (Math.abs(sin) < 1e-8) {
    if (Math.abs(dx) > t.stoneWidth / 2) return
  } else {
    const side = s.y - dx * cos / sin, extent = t.stoneWidth / (2 * Math.abs(sin))
    top = Math.min(top, side + extent)
    bottom = Math.max(bottom, side - extent)
  }
  if (bottom < top) return { top, bottom }
}

export function exposure(bed: Bed, s: Embedded) {
  let count = 0, sum = 0, covered = false
  patch(s, t.stoneWidth / 2 + step * 2, t.stoneLength / 2 + step * 2, (i, p) => {
    const face = rockFace(s, p)
    if (face) {
      if (bed.depth[i] < -face.top) covered = true
    } else {
      sum += Math.max(0, Math.min(1, (bed.depth[i] + s.y) / t.stoneHeight + 0.5))
      count++
    }
  })
  s.exposure = sum / count
  return !covered && s.exposure >= t.releaseShare
}

export function brush(bed: Bed, at: Point, power: number, rocks: Embedded[], blocked: (p: Point) => boolean) {
  const radius = power ? t.ramRadius : t.digRadius, core = power ? t.ramCore : t.digCore
  let volume = 0, moved = false
  patch(at, radius, radius, (i, p) => {
    const dist = Math.sqrt((p.x - at.x) ** 2 + (p.z - at.z) ** 2)
    if (dist >= radius || blocked(p)) return
    const u = Math.min(1, (radius - dist) / (radius - core))
    const weight = u * u * (3 - 2 * u)
    const before = bed.depth[i]
    const face = rocks.map(s => rockFace(s, p)).find(Boolean)
    if (face && before >= -face.top) return
    if (power) {
      if (bed.firmness[i] === 1) return
      bed.firmness[i] = Math.min(1, bed.firmness[i] + weight * power / t.blows)
    } else {
      if (before === t.firmDepth) return
      const depth = Math.min(t.firmDepth, before + weight * t.bite)
      const reached = face && depth >= -face.top
      bed.depth[i] = reached ? -face.bottom : depth
      bed.firmness[i] = 0
      volume += ((reached ? -face.top : depth) - before) * step ** 2 *
        (i % stride === 0 || i % stride === t.across ? 0.5 : 1) * (p.z === 0 || p.z === t.length ? 0.5 : 1)
      if (reached) {
        bed.heights[i] = face.bottom
        moved = true
        return
      }
    }
    bed.heights[i] = -bed.depth[i] + (1 - bed.firmness[i]) * bed.relief[i]
    moved = true
  })
  if (moved) {
    const min = Math.max(0, Math.floor((at.z - radius - step) / span))
    const max = Math.min(bed.revisions.length - 1, Math.floor((at.z + radius + step) / span))
    for (let i = min; i <= max; i++) bed.revisions[i]++
  }
  return { moved, volume }
}
