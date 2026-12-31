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
    // High soil is ochre, dug soil is rust and compacted soil is dark umber.
    const depth = Math.min(1, -height / t.depth)
    const packed = bed.firmness[sample]
    // Darken the hollows of the actual loose relief, fading to an even
    // shade as the same vertices are compressed into the firm plane.
    const hollow = Math.max(0, -height - t.depth) / t.looseRelief
    const loose = (1 - packed) * (1 - 0.38 * hollow)
    colors[4 * i] = wall ? 0.5 : (0.94 - depth * 0.25) * loose + 0.32 * packed
    colors[4 * i + 1] = wall ? 0.29 : (0.73 - depth * 0.34) * loose + 0.205 * packed
    colors[4 * i + 2] = wall ? 0.19 : (0.42 - depth * 0.21) * loose + 0.15 * packed
    colors[4 * i + 3] = 1
  }
  VertexData.ComputeNormals(xyz, indices, normals)
  mesh.updateVerticesData('position', xyz, true)
  mesh.updateVerticesData('normal', normals)
  mesh.updateVerticesData('color', colors)
}
