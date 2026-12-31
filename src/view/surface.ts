import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { stride, xAt, zAt } from '../rules/bed.ts'
import type { Bed } from '../rules/bed.ts'
import { tuning as t } from '../tuning.ts'

// One continuous, smooth-shaded surface. Duplicate the end rows so vertical
// trench walls don't bend the normals of the bed along tile boundaries.
const positions: number[] = [], indices: number[] = []
for (let row = 0; row <= t.along; row++) {
  for (let col = 0; col < stride; col++) {
    positions.push(xAt(col), 0, zAt(row) - t.length / 2)
    if (row === t.along || col === t.across) continue
    const i = row * stride + col
    indices.push(i, i + 1, i + stride, i + 1, i + stride + 1, i + stride)
  }
}
const surfaceCount = positions.length / 3
for (const row of [0, t.along]) {
  for (let col = 0; col < stride; col++) {
    const i = positions.length / 3
    const x = xAt(col), z = zAt(row) - t.length / 2
    positions.push(x, 0, z, x, -t.firmDepth, z)
    if (col === t.across) continue
    if (row === 0) indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
    else indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3)
  }
}

export function surface(material: StandardMaterial, bed: Bed) {
  const mesh = new Mesh('bed', material.getScene())
  mesh.material = material
  // Each active trench owns its vertex buffers.
  mesh.setVerticesData('position', new Float32Array(positions), true)
  mesh.setVerticesData('normal', new Float32Array(positions.length), true)
  mesh.setVerticesData('color', new Float32Array(positions.length / 3 * 4), true)
  mesh.setIndices(indices)
  updateSurface(mesh, bed)
  return mesh
}

export function updateSurface(mesh: Mesh, bed: Bed) {
  const xyz = mesh.getVerticesData('position')!
  const colors = mesh.getVerticesData('color')!
  const normals = mesh.getVerticesData('normal')!
  for (let i = 0; i < xyz.length / 3; i++) {
    const wall = i >= surfaceCount
    const j = i - surfaceCount
    const sample = wall ? (j < stride * 2 ? 0 : stride * t.along) + Math.floor(j / 2) % stride : i
    const height = bed.heights[sample]
    xyz[3 * i + 1] = wall && j % 2 ? -t.firmDepth : height
    const depth = Math.min(1, -height / t.depth)
    const packed = bed.firmness[sample]
    // Compaction lowers the surface too. Undo that part before shading
    // hollows, so depth and firmness do not both darken unfinished soil.
    const original = packed < 1 ? (height + packed * t.firmDepth) / (1 - packed) : 0
    const hollow = Math.max(0, Math.min(1, (-original - t.depth) / t.looseRelief))
    // Keep unfinished rims distinct right up to the last fraction of work.
    const loose = packed < 1 ? 1 - 0.42 * packed : 0
    const grain = 0.06 * Math.sin(bed.phase + sample * 37.5 + sample ** 2 * 0.19)
    const shade = 1 - 0.45 * hollow - depth * (0.045 + grain)
    colors[4 * i] = wall ? 0.44 : (0.76 + depth * 0.27) * shade * loose + 0.245 * (1 - loose)
    colors[4 * i + 1] = wall ? 0.23 : (0.43 + depth * 0.36) * shade * loose + 0.145 * (1 - loose)
    colors[4 * i + 2] = wall ? 0.12 : (0.21 + depth * 0.26) * shade * loose + 0.095 * (1 - loose)
    colors[4 * i + 3] = 1
  }
  VertexData.ComputeNormals(xyz, indices, normals)
  // Raking light on the actual slopes makes small ridges legible even
  // when looking straight down. A flat, rammed surface stays uniform.
  for (let i = 0; i < surfaceCount; i++) {
    const light = Math.min(1.24, Math.max(0.68, 1 + 0.85 * normals[3 * i] - 0.54 * normals[3 * i + 2]))
    for (let c = 0; c < 3; c++) colors[4 * i + c] *= light
  }
  mesh.updateVerticesData('position', xyz, true)
  mesh.updateVerticesData('normal', normals)
  mesh.updateVerticesData('color', colors)
}
