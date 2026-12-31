import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { tuning as t } from '../tuning.ts'
import { sample } from '../rules/bed.ts'
import { surface } from './surface.ts'
import { next } from '../rules/road.ts'
import type { Road } from '../rules/road.ts'
import { box, shape, taper, rockColor } from './shapes.ts'

export type Target = {
  tile: number
  kind: 'ground' | 'clump' | 'exposed' | 'slot' | 'pile' | 'drop'
  index: number
}

const half = t.width / 2
const end = t.length * t.tiles

export function landscape(material: StandardMaterial) {
  const parts = [box('#759f53', 0, -0.7, end / 2, 500, 0.2, 500)]
  for (const side of [-1, 1]) {
    parts.push(box('#89ad61', side * (100 + half), -0.31, end / 2, 200, 0.62, 400))
    parts.push(box('#d2b17b', side * (half + 0.15), 0, end / 2, 0.3, 0.02, end))
    for (let i = 0; i <= t.tiles; i++) {
      const x = side * (half + 0.14)
      parts.push(box('#885730', x, 0.22, i * t.length, 0.14, 0.44, 0.14),
        box('#fff1cc', x, 0.4, i * t.length, 0.15, 0.09, 0.15))
    }
  }
  for (const town of [false, true]) {
    const z = town ? end : 0
    const dir = town ? 1 : -1
    parts.push(box('#c8a574', 0, -0.31, z + dir * 60, t.width, 0.62, 120))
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
}

export function drawTile(material: StandardMaterial, road: Road, id: number) {
  const tile = road.tiles[id]
  const job = next(tile)
  const center = (id + 0.5) * t.length
  const meshes: Mesh[] = []
  function add(mesh: Mesh, kind: Target['kind'], index = 0, x = 0, z = 0) {
    mesh.position.set(x, 0, center + z)
    mesh.metadata = { tile: id, kind, index } satisfies Target
    mesh.isPickable = true
    meshes.push(mesh)
    return mesh
  }

  if (job === 'clear') {
    const grass = id % 2 ? '#a4bc53' : '#afc95d'
    add(shape(material, box(grass, 0, -0.3, 0, t.width, 0.6, t.length)), 'ground')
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
    return meshes
  }

  const paving = job === 'lay' || job === 'done'
  if (paving) {
    add(shape(material, box('#424644', 0, -t.firmDepth - 0.1, 0, t.width, 0.2, t.length)), 'ground')
  } else add(surface(material, tile.bed), 'ground')

  if (job === 'dig' || job === 'ram') {
    const pad = [box('#ba9156', 0, 0.01, 0, t.pileWidth, 0.02, t.pileLength)]
    for (const side of [-1, 1]) {
      pad.push(box('#ffe296', side * (t.pileWidth - t.pileBorder) / 2, 0.021, 0,
        t.pileBorder, 0.012, t.pileLength))
      pad.push(box('#ffe296', 0, 0.021, side * (t.pileLength - t.pileBorder) / 2,
        t.pileWidth, 0.012, t.pileBorder))
    }
    add(shape(material, ...pad), 'drop', 0, t.pileX)
  }
  const w = t.width / t.columns
  const d = t.length / Math.ceil(t.slots / t.columns)
  tile.stones.forEach((stone, i) => {
    if (stone.place === 'exposed') {
      const y = tile.bed.heights[sample(stone)]
      const rock = add(shape(material,
        box(rockColor(i), 0, y + 0.055, 0, 0.62, 0.38, 0.68)
      ), 'exposed', i, stone.x, stone.z - t.length / 2)
      rock.rotation.y = Math.sin(stone.z * 4) * 0.22
    } else if (stone.place === 'pile') {
      add(shape(material, box(rockColor(i), 0, 0.18, 0, 0.69, 0.36, 0.82)),
        'pile', i, t.pileX + (i % 2 - 0.5) * 0.75, (Math.floor(i / 2) - 1) * 0.91)
    }
  })
  if (paving) {
    for (let i = 0; i < t.slots; i++) {
      const x = -half + (i % t.columns + 0.5) * w
      const z = -t.length / 2 + (Math.floor(i / t.columns) + 0.5) * d
      const index = tile.stones.findIndex(s => s.place === i)
      const slab = index >= 0
        ? box(rockColor(index), 0, -t.firmDepth / 2 + 0.02, 0, w - 0.05, t.firmDepth + 0.04, d - 0.05)
        : box('#888e80', 0, -t.firmDepth + 0.01, 0, w - 0.14, 0.02, d - 0.14)
      add(shape(material, slab), index >= 0 ? 'ground' : 'slot', i, x, z)
    }
  }
  return meshes
}
