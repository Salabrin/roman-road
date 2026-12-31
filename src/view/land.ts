import { rockScale } from '../rules/supply.ts'
import type { Boulder } from '../rules/supply.ts'
import { Quaternion } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { tuning as t } from '../tuning.ts'
import { sample } from '../rules/bed.ts'
import { surface } from './surface.ts'
import { level, type Road } from '../rules/road.ts'
import { box, shape, taper, rockColor } from './shapes.ts'

export type Target = {
  tile: number
  kind: 'paved' | 'boulder' | 'ground' | 'clump' | 'exposed' | 'slot' | 'loose' | 'open'
  index: number
}

const half = t.width / 2
const end = t.length * t.tiles

export function landscape(material: StandardMaterial) {
  const parts = [box('#653f2f', 0, -0.7, end / 2, 500, 0.2, 500)]
  const open = []
  for (const side of [-1, 1]) {
    open.push(box('#89ad61', side * (100 + half), -0.31, end / 2, 200, 0.62, 400))
    open.push(box('#d2b17b', side * (half + 0.15), 0, end / 2, 0.3, 0.02, end))
    for (let i = 0; i <= t.tiles; i++) {
      const x = side * (half + 0.14)
      parts.push(box('#885730', x, 0.22, i * t.length, 0.14, 0.44, 0.14),
        box('#fff1cc', x, 0.4, i * t.length, 0.15, 0.09, 0.15))
    }
  }
  for (const town of [false, true]) {
    const z = town ? end : 0
    const dir = town ? 1 : -1
    open.push(box('#c8a574', 0, -0.31, z + dir * 60, t.width, 0.62, 120))
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = ((town ? 5.2 : 7.2) + i * 3.75) * side
        const h = (town ? 6 : 2.7) + i % 2
        const at = town ? z + 4 + i * 1.6 : 2.6 - i * 2
        parts.push(box('#ecc791', x, h / 2, at, 3.6, h, 4),
          box('#ae5236', x, h + 0.35, at, 4, 0.7, 4.4),
          box('#684134', x - side * 1.81, 0.95, at, 0.05, 1.9, 1.1),
          box('#6b5041', x, h * 0.64, at - 2, 0.82, 0.95, 0.08))
      }
      if (town) parts.push(box('#e3b881', side * 3.7, 5, z + 3, 2.9, 10, 3),
        box('#b65939', side * 3.7, 10, z + 3, 3.2, 0.65, 3.2))
    }
    if (town) parts.push(box('#ecc791', 0, 6, z + 3, 5, 2, 2))
  }
  shape(material, ...parts).isPickable = true
  const terrain = shape(material, ...open)
  terrain.isPickable = true
  terrain.metadata = { tile: -1, kind: 'open', index: 0 } satisfies Target
}

export function drawLoose(material: StandardMaterial, stone: Road['loose'][number]) {
  const mesh = shape(material, box(rockColor(stone.id), 0, 0, 0,
    t.stoneWidth, t.stoneHeight, t.stoneLength))
  mesh.rotationQuaternion = Quaternion.Identity()
  moveLoose(mesh, stone)
  mesh.metadata = { tile: -1, kind: 'loose', index: stone.id } satisfies Target
  mesh.isPickable = true
  return mesh
}

export function moveLoose(mesh: Mesh, stone: Road['loose'][number]) {
  const { x, y, z, w } = stone.rotation
  if (stone.sleeping && mesh.position.equalsToFloats(stone.x, stone.y, stone.z) &&
      mesh.rotationQuaternion!.equalsToFloats(x, y, z, w)) return
  mesh.position.set(stone.x, stone.y, stone.z)
  mesh.rotationQuaternion!.set(x, y, z, w)
  mesh.computeWorldMatrix(true)
}

export function drawTile(material: StandardMaterial, road: Road, id: number) {
  const tile = road.tiles[id]
  const center = (id + 0.5) * t.length
  const meshes: Mesh[] = []
  function add(mesh: Mesh, kind: Target['kind'], index = 0, x = 0, z = 0) {
    mesh.position.set(x, 0, center + z)
    mesh.metadata = { tile: id, kind, index } satisfies Target
    mesh.isPickable = true
    meshes.push(mesh)
    return mesh
  }

  const grassLeft = tile.plants.some(p => p.cuts)
  if (grassLeft && !tile.bed.removed && !tile.bed.firmness.some(Boolean)) {
    const grass = id % 2 ? '#a4bc53' : '#afc95d'
    add(shape(material, box(grass, 0, -0.3, 0, t.width, 0.6, t.length)), 'ground')
  } else add(surface(material, tile.bed, grassLeft), 'ground')

  tile.plants.forEach(({ x, z, cuts, size }, i) => {
    if (!cuts) return
    const flip = x < 0 ? 1 : -1
    const plant = add(shape(material,
      taper('#708d3c', 0, 0.012, 0, 0.93, 0.9, 0.02),
      taper('#377145', -0.22 * flip, 0.24, 0.05, 0.39, 0.19, 0.5, 0.55 * flip),
      taper('#508339', 0.2 * flip, 0.2, -0.04, 0.41, 0.17, 0.45, -0.68 * flip),
      taper('#32623b', 0, 0.37, 0, 0.41, 0.14, 0.74, -0.12 * flip),
      taper('#72993b', 0, 0.16, -0.19, 0.29, 0.13, 0.34, 0.32 * flip)
    ), 'clump', i, x, z - t.length / 2)
    plant.scaling.setAll(size)
    if (size === t.plants[2].size && cuts === 1) plant.scaling.y *= 0.53
  })
  const w = t.width / t.columns
  const d = t.length / Math.ceil(t.slots / t.columns)
  tile.stones.forEach(stone => {
    if (stone.place === 'exposed') {
      const y = tile.bed.heights[sample(stone)]
      add(shape(material,
        box(rockColor(stone.id), 0, y + 0.055, 0, t.stoneWidth, t.stoneHeight, t.stoneLength)
      ), 'exposed', stone.id, stone.x, stone.z - t.length / 2)
    }
  })
  for (let i = 0; i < t.slots; i++) {
    const x = -half + (i % t.columns + 0.5) * w
    const z = -t.length / 2 + (Math.floor(i / t.columns) + 0.5) * d
    const index = tile.slots[i]
    if (index === null && !level(tile, i)) continue
    const slab = index !== null
      ? box(rockColor(index), 0, -t.firmDepth / 2 + 0.02, 0, w - 0.05, t.firmDepth + 0.04, d - 0.05)
      : box('#614235', 0, -t.firmDepth + 0.01, 0, w - 0.14, 0.02, d - 0.14)
    add(shape(material, slab), index !== null ? 'paved' : 'slot', i, x, z)
  }
  return meshes
}

export function drawRock(material: StandardMaterial, b: Boulder) {
  const r = t.boulderRadius, h = t.boulderHeight
  const parts = [
    taper('#585866', 0, h * 0.07, 0, r * 2, r * 1.97, h * 0.14),
    taper('#777982', 0, h * 0.21, 0, r * 1.97, r * 2, h * 0.16),
    taper('#95949b', 0, h * 0.5, 0, r * 2, r * 1.76, h * 0.43),
    taper('#63616b', 0, h * 0.687, 0, r * 1.83, r * 1.82, h * 0.045),
    taper('#b6b2ab', 0.025, h * 0.8, 0, r * 1.8, r * 1.32, h * 0.24),
    taper('#cbc5b7', 0.03, h * 0.95, 0, r * 1.32, r * 0.99, h * 0.1),
  ]
  // Break up the cut faces, with the same rake on adjoining strata.
  for (const part of parts) {
    const xyz = part.positions!
    for (let i = 0; i < xyz.length; i += 3) {
      const fraction = xyz[i + 1] / h
      const slope = (xyz[i] * 0.11 + xyz[i + 2] * 0.18) * Math.sin(fraction * Math.PI)
      xyz[i + 1] += slope
      xyz[i + 2] += Math.sin(fraction * Math.PI) * (0.09 * Math.cos(b.first) + 0.10 * xyz[i])
    }
  }
  // Deepen a jagged fissure across the top and down both faces.
  if (b.hits) {
    const width = 0.035 * b.hits
    parts.push(box('#443835', 0, h * 0.91, 0, width, 0.2 * h, 1.18 * r, 0.3))
    for (const side of [-1, 1]) {
      parts.push(box('#514544', side * 0.68 * r, h * 0.82, 0.04, r * 0.37, h * 0.25, width, 0.22))
      parts.push(box('#514544', 0.02, h * 0.82, side * 0.68 * r, width, h * 0.25, r * 0.37, -0.47))
      if (b.hits > 1) parts.push(box('#463b34', 0, h * 0.62, side * 0.84 * r, width, h * 0.28, r * 0.2, 0.39))
    }
  }
  const mesh = shape(material, ...parts)
  mesh.scaling.setAll(rockScale(b))
  mesh.position.set(b.x, 0, b.z)
  mesh.metadata = { kind: 'boulder', tile: -1, index: b.first } satisfies Target
  mesh.isPickable = true
  mesh.computeWorldMatrix(true)
  return mesh
}
