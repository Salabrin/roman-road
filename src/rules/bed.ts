import { tuning as t } from '../tuning.ts'

// Local x runs from -width/2 to width/2, z from the near edge to the far one.
export type Point = { x: number, z: number }
export const stride = t.across + 1
const count = stride * (t.along + 1)
export const xAt = (column: number) => (column / t.across - 0.5) * t.width
export const zAt = (row: number) => row / t.along * t.length

export function sample(p: Point) {
  return Math.round(p.z / t.length * t.along) * stride + Math.round((p.x / t.width + 0.5) * t.across)
}

export function makeBed(phase: number) {
  return {
    phase,
    heights: new Float32Array(count),
    firmness: new Float64Array(count),
    // Count only soil actually lifted. Compaction also changes heights.
    removed: { left: 0, right: 0 },
    dug: 0,
    firm: 0,
  }
}
export type Bed = ReturnType<typeof makeBed>
export const dug = (bed: Bed) => bed.dug / count >= t.dugFraction
export const firm = (bed: Bed) => bed.firm / count >= t.firmFraction

function brush(p: Point, core: number, radius: number, visit: (i: number, w: number) => boolean) {
  if (!(Math.abs(p.x) <= t.width / 2 && p.z >= 0 && p.z <= t.length)) return false
  let changed = false
  for (let row = 0; row <= t.along; row++) {
    const dz = zAt(row) - p.z
    if (Math.abs(dz) >= radius) continue
    for (let col = 0; col <= t.across; col++) {
      const dx = xAt(col) - p.x
      const d = Math.sqrt(dx * dx + dz * dz)
      if (d >= radius) continue
      const s = Math.min(1, (radius - d) / (radius - core))
      if (visit(row * stride + col, s * s * (3 - 2 * s))) changed = true
    }
  }
  return changed
}

export function spadePhase(elapsedMs: number) {
  if (!(elapsedMs >= 0 && elapsedMs < t.driveMs + t.seatedMs)) return 'expired'
  return elapsedMs < t.driveMs ? 'driving' : 'seated'
}

export function scoop(bed: Bed, p: Point, elapsedMs: number) {
  const phase = spadePhase(elapsedMs)
  if (phase === 'expired') return false
  const bite = phase === 'seated' ? 1 : t.smallBite
  const area = t.width * t.length / (t.across * t.along)
  const side = p.x < 0 ? 'left' : 'right'
  return brush(p, t.digCore, t.digRadius, (i, w) => {
    // Smooth variation in the loose floor survives overlapping scoops.
    const x = xAt(i % stride), z = zAt(Math.floor(i / stride))
    const relief = 0.5 + 0.26 * Math.sin(6 * x + 3 * z + bed.phase) +
      0.22 * Math.cos(8 * z - 4 * x - bed.phase)
    const floor = -t.depth - t.looseRelief * relief
    const before = bed.heights[i]
    bed.heights[i] = Math.max(floor, before - bite * w * (t.depth + t.looseRelief))
    const border = (Math.abs(x) === t.width / 2 ? 0.5 : 1) * (z === 0 || z === t.length ? 0.5 : 1)
    bed.removed[side] += (before - bed.heights[i]) * area * border
    if (before > -t.depth && bed.heights[i] <= -t.depth) bed.dug++
    return before !== bed.heights[i]
  })
}

export function ram(bed: Bed, p: Point) {
  return brush(p, t.ramCore, t.ramRadius, (i, w) => {
    const old = bed.firmness[i]
    if (old === 1) return false
    const value = Math.min(1, old + w / t.blows)
    bed.firmness[i] = value
    bed.heights[i] += (-t.firmDepth - bed.heights[i]) * (value - old) / (1 - old)
    if (value === 1) bed.firm++
    return true
  })
}
