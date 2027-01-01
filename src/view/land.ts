import { rockScale } from '../rules/supply.ts'
import type { Boulder } from '../rules/supply.ts'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { tuning as t } from '../tuning.ts'
import { span } from '../rules/bed.ts'
import { type Road } from '../rules/road.ts'
import { block, box, shape, taper, rockColor } from './shapes.ts'

export type Target = {
  kind: 'paved' | 'boulder' | 'ground' | 'clump' | 'exposed' | 'loose' | 'open'
  index: number
}

const half = t.width / 2
const end = t.length

export function landscape(material: StandardMaterial) {
  const parts = [box('#653f2f', 0, -0.7, end / 2, 500, 0.2, 500)]
  const open = []
  for (const side of [-1, 1]) {
    open.push(box('#89ad61', side * (100 + half), -0.31, end / 2, 200, 0.62, 400))
    open.push(box('#d2b17b', side * (half + 0.15), 0, end / 2, 0.3, 0.02, end))
    for (const i of [0,1]) {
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
  terrain.metadata = { kind: 'open', index: 0 } satisfies Target
}

export function drawLoose(material: StandardMaterial, stone: Road['loose'][number], blows:number) {
  const progress=blows/t.dressBlows
  const trimmed=blows===t.dressBlows ? 0 : stone.height*0.4*progress
  const face=block(stone.id,progress,t.stoneWidth,stone.height-trimmed,t.stoneLength)
  // Trim from the exposed side while the rough collision shape remains.
  const {x,z}=stone.rotation
  const sign=1-2*(x*x+z*z)<0 ? 1 : -1
  for(let i=1;i<face.positions!.length;i+=3) face.positions![i]+=sign*trimmed/2
  const mesh=shape(material,face)
  mesh.rotationQuaternion = Quaternion.Identity()
  moveLoose(mesh, stone)
  mesh.metadata = { kind: 'loose', index: stone.id } satisfies Target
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

export function drawGround(material: StandardMaterial, road: Road, id: number) {
  const meshes: Mesh[] = []
  function add(mesh: Mesh, kind: Target['kind'], index = 0, x = 0, z = 0) {
    mesh.position.set(x, 0, z)
    mesh.metadata = { kind, index } satisfies Target
    mesh.isPickable = true
    meshes.push(mesh)
    return mesh
  }
  const here = (p: { z: number }) => Math.floor(p.z / span) === id
  road.plants.forEach((a, i) => {
    if (!a.cuts || !here(a)) return
    const flip = a.x < 0 ? 1 : -1
    const plant = add(shape(material,
      taper('#708d3c', 0, 0.047, 0, t.rootRadius * 2, t.rootRadius * 1.92, 0.11),
      taper('#377145', -0.32 * flip, 0.25, 0.05, 0.48, 0.2, 0.5, 0.75 * flip),
      taper('#508339', 0.3 * flip, 0.23, -0.04, 0.46, 0.17, 0.5, -0.86 * flip),
      taper('#32623b', 0, 0.37, 0, 0.41, 0.14, 0.74, -0.12 * flip),
      taper('#72993b', 0, 0.16, -0.32, 0.39, 0.13, 0.34, 0.32 * flip)
    ), 'clump', i, a.x, a.z)
    plant.scaling.setAll(a.size)
    if (a.size === t.plants[2].size && a.cuts === 1) plant.scaling.y *= 0.53
  })
  for (const s of road.buried) if (here(s)) {
    const rock = add(shape(material, block(s.id,0,
      t.stoneWidth, t.stoneHeight, t.stoneLength)), 'exposed', s.id, s.x, s.z)
    rock.position.y = s.y
    rock.rotation.z = s.tilt
  }
  for (const s of road.paving) if (here(s)) {
    add(shape(material,
      box('#62616a', 0, -t.firmDepth / 2, 0, t.paverWidth, t.firmDepth + 0.05, t.paverLength),
      box(rockColor(s.id), 0, 0.02, 0, t.paverWidth - 0.035, 0.04, t.paverLength - 0.035)
    ), 'paved', s.id, s.x, s.z)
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
  const mesh = shape(material, ...parts)
  mesh.scaling.setAll(rockScale(b))
  mesh.position.set(b.x, 0, b.z)
  mesh.metadata = { kind: 'boulder', index: b.first } satisfies Target
  mesh.isPickable = true
  mesh.computeWorldMatrix(true)
  return mesh
}

// Anchor each cut in the rock's own coordinates, so old fractures
// recede with the face when the next block separates.
export function scar(material:StandardMaterial,rock:Mesh,at:Vector3,normal:Vector3) {
  const spot=Vector3.TransformCoordinates(at,rock.getWorldMatrix().clone().invert())
  const scars=rock.getChildMeshes()
  const old=scars.find(m=>Vector3.Distance(m.position,spot)<0.26)
  const hits=(old?.metadata?.hits??0)+1
  if(old) spot.copyFrom(old.position)
  old?.dispose()
  const n=Math.min(hits,10)
  const parts=[box('#342e30',0,0,0,0.07+n*0.011,0.056+n*0.009,0.055,0.47)]
  for(let i=0;i<Math.min(n+2,7);i++){
    const a=i*2.41
    const length=0.07+n*0.017+(i%2)*0.036
    const width=0.011+n*0.0016
    const x=Math.cos(a)*length, y=Math.sin(a)*length
    parts.push(box('#423c3e',x/2,y/2,0,length,width,0.042,a),
      box('#574944',x+Math.cos(a+0.54)*length*0.23,y+Math.sin(a+0.54)*length*0.23,
        0,length*0.52,width*0.63,0.028,a+0.54))
  }
  const cut=shape(material,...parts)
  cut.parent=rock
  cut.metadata={hits}
  cut.position.copyFrom(spot)
  cut.rotationQuaternion=Quaternion.FromUnitVectorsToRef(Vector3.Forward(),normal,Quaternion.Identity())
}
