import { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { cells, stride } from '../rules/bed.ts'
import type { Road } from '../rules/road.ts'
import { tuning as t } from '../tuning.ts'

// The ends and verges already have vertical faces. Interior joins need
// only the same row of vertices in each mesh, with matching normals.
const indices: number[] = []
for (let row = 0; row < t.along; row++) {
  for (let col = 0; col < t.across; col++) {
    const i = row * stride + col
    indices.push(i, i + 1, i + stride, i + 1, i + stride + 1, i + stride)
  }
}

const step = t.length / t.along
const last = t.tiles * t.along
function height(road: Road, col: number, row: number) {
  const tile = Math.min(t.tiles - 1, Math.floor(row / t.along))
  return road.tiles[tile].bed.heights[(row - tile * t.along) * stride + col]
}

// Project the contact marks onto the same two triangles as the ground.
export function surfaceHeight(road: Road, x: number, z: number) {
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
  const bed = road.tiles[id].bed
  const grass = road.tiles[id].plants.some(p => p.cuts)
  const xyz = new Float32Array(cells.length * 3)
  const normals = new Float32Array(xyz.length)
  const colors = new Float32Array(cells.length * 4)
  for (let i = 0; i < cells.length; i++) {
    const col = i % stride, row = id * t.along + Math.floor(i / stride)
    xyz[3 * i] = cells[i].x
    xyz[3 * i + 1] = bed.heights[i]
    xyz[3 * i + 2] = row * step

    const l = Math.max(0, col - 1), r = Math.min(t.across, col + 1)
    const a = Math.max(0, row - 1), b = Math.min(last, row + 1)
    const nx = (height(road, l, row) - height(road, r, row)) / ((r - l) * t.width / t.across)
    const nz = (height(road, col, a) - height(road, col, b)) / ((b - a) * step)
    const length = Math.hypot(nx, 1, nz)
    normals[3 * i] = nx / length
    normals[3 * i + 1] = 1 / length
    normals[3 * i + 2] = nz / length

    const depth = Math.min(1, -bed.soil[i] / t.depth)
    const packed = bed.firmness[i]
    const hollow = Math.max(0, Math.min(1, (-bed.soil[i] - t.depth) / t.looseRelief))
    const loose = packed < 1 ? 1 - 0.42 * packed : 0
    const sample = row * stride + col
    const grain = 0.06 * Math.sin(road.tiles[0].bed.phase + sample * 37.5 + sample ** 2 * 0.19)
    const shade = 1 - 0.45 * hollow - depth * (0.045 + grain)
    const light = Math.min(1.24, Math.max(0.68, 1 + (0.85 * nx - 0.54 * nz) / length))
    const turf = grass && !depth && !packed
    colors[4 * i] = light * (turf ? 0.66 : (0.76 + depth * 0.27) * shade * loose + 0.245 * (1 - loose))
    colors[4 * i + 1] = light * (turf ? 0.76 : (0.43 + depth * 0.36) * shade * loose + 0.145 * (1 - loose))
    colors[4 * i + 2] = light * (turf ? 0.34 : (0.21 + depth * 0.26) * shade * loose + 0.095 * (1 - loose))
    colors[4 * i + 3] = 1
  }
  mesh.setVerticesData('position', xyz)
  mesh.setVerticesData('normal', normals)
  mesh.setVerticesData('color', colors, true)
  mesh.setIndices(indices)
  return mesh
}
