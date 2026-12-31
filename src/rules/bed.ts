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
    removed: 0,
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

export function scoop(bed: Bed, p: Point) {
  const area = t.width * t.length / (t.across * t.along)
  return brush(p, t.digCore, t.digRadius, (i, w) => {
    // Smooth variation in the loose floor survives overlapping scoops.
    const x = xAt(i % stride), z = zAt(Math.floor(i / stride))
    const relief = 0.5 + 0.26 * Math.sin(6 * x + 3 * z + bed.phase) +
      0.22 * Math.cos(8 * z - 4 * x - bed.phase)
    const floor = -t.depth - t.looseRelief * relief
    const before = bed.heights[i]
    bed.heights[i] = Math.max(floor, before - w * (t.depth + t.looseRelief))
    const border = (Math.abs(x) === t.width / 2 ? 0.5 : 1) * (z === 0 || z === t.length ? 0.5 : 1)
    bed.removed += (before - bed.heights[i]) * area * border
    if (before > -t.depth && bed.heights[i] <= -t.depth) bed.dug++
    return before !== bed.heights[i]
  })
}

// Once the last stone is out, take the remaining shallow edges down
// to grade. Leave the worked relief and the local ram strokes intact.
export function finishDig(bed: Bed) {
  const area = t.width * t.length / (t.across * t.along)
  for (let i = 0; i < count; i++) {
    if (bed.heights[i] <= -t.depth) continue
    const edgeX = i % stride === 0 || i % stride === t.across
    const edgeZ = i < stride || i >= count - stride
    bed.removed += (bed.heights[i] + t.depth) * area * (edgeX ? 0.5 : 1) * (edgeZ ? 0.5 : 1)
    // Float32 rounds 0.32 toward zero. Keep the stored sample at least that deep.
    bed.heights[i] = -t.depth - 1e-7
  }
  bed.dug = count
}

export function ram(bed: Bed, p: Point, power: number) {
  const changed = brush(p, t.ramCore, t.ramRadius, (i, w) => {
    const old = bed.firmness[i]
    if (old === 1) return false
    const value = Math.min(1, old + power * w / t.blows)
    bed.firmness[i] = value
    bed.heights[i] += (-t.firmDepth - bed.heights[i]) * (value - old) / (1 - old)
    if (value === 1) bed.firm++
    return true
  })
  if (firm(bed)) {
    bed.firmness.fill(1)
    bed.heights.fill(-t.firmDepth)
    bed.firm = count
  }
  return changed
}

export function heapScale(removed: number) {
  return Math.cbrt(removed / (t.width * t.length * (t.depth + t.looseRelief)))
}
