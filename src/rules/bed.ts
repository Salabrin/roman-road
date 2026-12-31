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
    soil: new Float32Array(count),
    heights: new Float32Array(count),
    firmness: new Float64Array(count),
    // Count only soil actually lifted. Compaction also changes heights.
    removed: 0,
    dug: 0,
    firm: 0,
  }
}
export type Bed = ReturnType<typeof makeBed>
export const dug = (bed: Bed) => bed.dug === count
export const firm = (bed: Bed) => bed.firm === count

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

export const cells = Array.from({ length: count }, (_, i) => ({
  x: xAt(i % stride), z: zAt(Math.floor(i / stride)),
}))

export function placeAt(p: Point) {
  const column = Math.min(t.columns - 1, Math.floor((p.x / t.width + 0.5) * t.columns))
  const rows = Math.ceil(t.slots / t.columns)
  return column + t.columns * Math.min(rows - 1, Math.floor(p.z / t.length * rows))
}
export const places = Array.from({ length: t.slots }, (_, index) =>
  cells.flatMap((p, i) => placeAt(p) === index ? [i] : []))

type Protect = (i: number) => boolean
const area = t.width * t.length / (t.across * t.along)

// Keep the cut separate from the pressed surface. A blow can never
// excavate a cell, and removing soil takes that cell's firmness with it.
function cut(bed: Bed, i: number, height: number) {
  const before = bed.soil[i]
  bed.soil[i] = height
  if (before === bed.soil[i]) return false
  if (bed.firmness[i] === 1) bed.firm--
  bed.firmness[i] = 0
  bed.heights[i] = bed.soil[i]
  const { x, z } = cells[i]
  const border = (Math.abs(x) === t.width / 2 ? 0.5 : 1) * (z === 0 || z === t.length ? 0.5 : 1)
  bed.removed += (before - bed.soil[i]) * area * border
  if (bed.soil[i] <= -t.depth) bed.dug++
  return true
}

export function scoop(bed: Bed, p: Point, protectedAt: Protect) {
  return brush(p, t.digCore, t.digRadius, (i, w) => {
    if (bed.soil[i] <= -t.depth || protectedAt(i)) return false
    const { x, z } = cells[i]
    const relief = 0.5 + 0.26 * Math.sin(6 * x + 3 * z + bed.phase) +
      0.22 * Math.cos(8 * z - 4 * x - bed.phase)
    return cut(bed, i, Math.max(-t.depth - t.looseRelief * relief,
      bed.soil[i] - w * (t.depth + t.looseRelief)))
  })
}

function press(bed: Bed, i: number, power: number) {
  if (bed.firmness[i] === 1) return false
  const value = Math.min(1, bed.firmness[i] + power / t.blows)
  bed.firmness[i] = value
  const soil = bed.soil[i]
  const target = soil <= -t.depth ? -t.firmDepth : soil - t.shallowSink
  bed.heights[i] = soil + (target - soil) * value
  if (value === 1) bed.firm++
  return true
}

export function ram(bed: Bed, p: Point, power: number, protectedAt: Protect) {
  return brush(p, t.ramCore, t.ramRadius, (i, w) => !protectedAt(i) && press(bed, i, power * w))
}

export function finishDig(bed: Bed, protectedAt: Protect) {
  if (dug(bed) || bed.dug < count * t.dugFraction) return
  for (let i = 0; i < count; i++) {
    if (bed.soil[i] > -t.depth && !protectedAt(i)) cut(bed, i, -t.depth - 1e-7)
  }
}

export function finishRam(bed: Bed, protectedAt: Protect) {
  if (firm(bed) || bed.firm < count * t.firmFraction) return
  for (let i = 0; i < count; i++) {
    if (bed.firmness[i] < 1 && !protectedAt(i)) press(bed, i, t.blows)
  }
}

export function heapScale(removed: number) {
  return Math.cbrt(removed / (t.width * t.length * (t.depth + t.looseRelief)))
}
