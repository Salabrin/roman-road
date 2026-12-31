import { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { cells, rows, step, stride } from '../rules/bed.ts'
import type { Road } from '../rules/road.ts'
import { tuning as t } from '../tuning.ts'

// The ends and verges already have vertical faces. Interior joins need
// only the same row of vertices in each mesh, with matching normals.
const indices: number[] = []
for (let row = 0; row < rows; row++) {
  for (let col = 0; col < t.across; col++) {
    const i = row * stride + col
    indices.push(i, i + 1, i + stride, i + 1, i + stride + 1, i + stride)
  }
}

const last = t.along
function height(road: Road, col: number, row: number) {
  return road.bed.heights[row * stride + col]
}

// Project the contact marks onto the same two triangles as the ground.
export function surfaceHeight(road: Road, x: number, z: number) {
  if (Math.abs(x) > t.width / 2 || z < 0 || z > t.length) return 0
  const u = (x / t.width + 0.5) * t.across, v = z / step
  const col = Math.min(t.across - 1, Math.floor(u)), row = Math.min(last - 1, Math.floor(v))
  const dx = u - col, dz = v - row
  const b = height(road, col + 1, row), c = height(road, col, row + 1)
  if (dx + dz <= 1) return height(road, col, row) * (1 - dx - dz) + b * dx + c * dz
  return height(road, col + 1, row + 1) * (dx + dz - 1) + b * (1 - dz) + c * (1 - dx)
}

export function surface(material: StandardMaterial, road: Road, id: number) {
  const mesh = new Mesh('bed', material.getScene())
  mesh.material = material
  const bed = road.bed
  const count = stride * (rows + 1)
  const xyz = new Float32Array(count * 3)
  const normals = new Float32Array(xyz.length)
  const colors = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    const col = i % stride, row = id * rows + Math.floor(i / stride)
    const k = id * rows * stride + i
    xyz[3 * i] = cells[k].x
    xyz[3 * i + 1] = bed.heights[k]
    xyz[3 * i + 2] = row * step

    const l = Math.max(0, col - 1), r = Math.min(t.across, col + 1)
    const a = Math.max(0, row - 1), b = Math.min(last, row + 1)
    const nx = (height(road, l, row) - height(road, r, row)) / ((r - l) * t.width / t.across)
    const nz = (height(road, col, a) - height(road, col, b)) / ((b - a) * step)
    const length = Math.hypot(nx, 1, nz)
    normals[3 * i] = nx / length
    normals[3 * i + 1] = 1 / length
    normals[3 * i + 2] = nz / length

    const pale = bed.depth[k] >= t.firmDepth
    const light = (1 - 0.14 * bed.firmness[k]) * Math.min(1.16, Math.max(0.71, 1 + (0.52 * nx - 0.39 * nz) / length))
    colors[4*i] = (pale ? 1 : 0.52 + bed.depth[k] * 0.5) * light
    colors[4*i+1] = (pale ? 0.85 : 0.28 + bed.depth[k] * 0.35) * light
    colors[4*i+2] = (pale ? 0.57 : 0.15 + bed.depth[k] * 0.16) * light
    colors[4 * i + 3] = 1
  }
  mesh.setVerticesData('position', xyz)
  mesh.setVerticesData('normal', normals)
  mesh.setVerticesData('color', colors, true)
  mesh.setIndices(indices)
  return mesh
}
