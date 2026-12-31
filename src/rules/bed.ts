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

// One grid for the road. Neighbouring tile views share their end row.
// Both places can read it, but a brush visits it only once.
export function makeGround() {
  const size = (t.along * t.tiles + 1) * stride
  const soil = new Float32Array(size), heights = new Float32Array(size)
  const firmness = new Float64Array(size)
  return (id: number, phase: number) => {
    const first = id * t.along * stride
    return {
      phase,
      soil: soil.subarray(first, first + count),
      heights: heights.subarray(first, first + count),
      firmness: firmness.subarray(first, first + count),
      removed: 0, dug: 0, firm: 0,
      nearChanged: false, farChanged: false,
    }
  }
}
export type Bed = ReturnType<ReturnType<typeof makeGround>>
export const dug = (bed: Bed) => bed.dug === count
export const firm = (bed: Bed) => bed.firm === count

function brush(p: Point, skipFirst: boolean, core: number, radius: number, visit: (i: number, w: number) => boolean) {
  let changed = false
  const center = p.z / t.length * t.along
  for (let row = skipFirst ? 1 : 0; row <= t.along; row++) {
    const dz = (row - center) * t.length / t.along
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

function touched(bed: Bed, i: number) {
  if (i < stride) bed.nearChanged = true
  if (i >= count - stride) bed.farChanged = true
}

// Read tile progress from the shared samples, including writes from a
// neighbour. Each tile owns half the volume along a common edge.
export function measure(bed: Bed) {
  let depth = 0, compacted = 0, volume = 0
  for (let i = 0; i < count; i++) {
    if (bed.soil[i] <= -t.depth) depth++
    if (bed.firmness[i] === 1) compacted++
    const edgeX = i % stride === 0 || i % stride === t.across
    const edgeZ = i < stride || i >= count - stride
    volume -= bed.soil[i] * (edgeX ? 0.5 : 1) * (edgeZ ? 0.5 : 1)
  }
  bed.dug = depth
  bed.firm = compacted
  bed.removed = volume * area
}

// Keep the cut separate from the pressed surface. A blow can never
// excavate a cell, and removing soil takes that cell's firmness with it.
function cut(bed: Bed, i: number, height: number) {
  const before = bed.soil[i]
  bed.soil[i] = height
  if (before === bed.soil[i]) return false
  touched(bed, i)
  bed.firmness[i] = 0
  bed.heights[i] = bed.soil[i]
  return true
}

export function scoop(bed: Bed, p: Point, skipFirst: boolean, phase: number, protectedAt: Protect) {
  return brush(p, skipFirst, t.digCore, t.digRadius, (i, w) => {
    if (bed.soil[i] <= -t.depth || protectedAt(i)) return false
    // Evaluate the original relief in stroke coordinates on both sides.
    const x = cells[i].x, z = cells[i].z - p.z + t.length / 2
    const relief = 0.5 + 0.26 * Math.sin(6 * x + 3 * z + phase) +
      0.22 * Math.cos(8 * z - 4 * x - phase)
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
  touched(bed, i)
  return true
}

export function ram(bed: Bed, p: Point, skipFirst: boolean, power: number, protectedAt: Protect) {
  return brush(p, skipFirst, t.ramCore, t.ramRadius, (i, w) => !protectedAt(i) && press(bed, i, power * w))
}

export function finishDig(bed: Bed, protectedAt: Protect) {
  if (dug(bed) || bed.dug < count * t.dugFraction) return false
  let changed = false
  for (let i = 0; i < count; i++) {
    if (bed.soil[i] > -t.depth && !protectedAt(i)) changed = cut(bed, i, -t.depth - 1e-7) || changed
  }
  return changed
}

export function finishRam(bed: Bed, protectedAt: Protect) {
  if (firm(bed) || bed.firm < count * t.firmFraction) return false
  let changed = false
  for (let i = 0; i < count; i++) {
    if (bed.firmness[i] < 1 && !protectedAt(i)) changed = press(bed, i, t.blows) || changed
  }
  return changed
}

export function heapScale(removed: number) {
  return Math.cbrt(removed / (t.width * t.length * (t.depth + t.looseRelief)))
}
