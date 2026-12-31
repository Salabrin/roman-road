import { CreateBoxVertexData } from '@babylonjs/core/Meshes/Builders/boxBuilder'
import { CreateCylinderVertexData } from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'

// Batch parts that move together. One material, one draw per pickable object.
function part(data: VertexData, hex: string, x: number, y: number, z: number, roll: number, pitch: number) {
  const color = Color3.FromHexString(hex)
  const colors = []
  for (let i = 0; i < data.positions!.length; i += 3) colors.push(color.r, color.g, color.b, 1)
  data.colors = colors
  return data.transform(Matrix.Compose(Vector3.One(), Quaternion.FromEulerAngles(pitch, 0, roll), new Vector3(x, y, z)))
}

export function box(hex: string, x: number, y: number, z: number, width: number, height: number, depth: number, roll = 0, pitch = 0) {
  return part(CreateBoxVertexData({ width, height, depth }), hex, x, y, z, roll, pitch)
}

export const rockColor = (i: number) => ['#a5abb0', '#c9c9bd', '#b3bac2'][i % 3]

export function taper(hex: string, x: number, y: number, z: number, base: number, top: number, height: number, roll = 0) {
  return part(CreateCylinderVertexData({ diameterBottom: base, diameterTop: top, height, tessellation: 7 }), hex, x, y, z, roll, 0)
}

export function shape(material: StandardMaterial, ...parts: VertexData[]) {
  const mesh = new Mesh('shape', material.getScene())
  parts[0].merge(parts.slice(1)).applyToMesh(mesh)
  mesh.material = material
  mesh.isPickable = false
  return mesh
}
