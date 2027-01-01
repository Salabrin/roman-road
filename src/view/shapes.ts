import { CreateSphereVertexData } from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import { CreateBoxVertexData } from '@babylonjs/core/Meshes/Builders/boxBuilder'
import { CreateCylinderVertexData } from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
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

export function taper(hex: string, x: number, y: number, z: number, base: number, top: number, height: number, roll = 0, tessellation = 7) {
  return part(CreateCylinderVertexData({ diameterBottom: base, diameterTop: top, height, tessellation }), hex, x, y, z, roll, 0)
}

export function shape(material: StandardMaterial, ...parts: VertexData[]) {
  const mesh = new Mesh('shape', material.getScene())
  parts[0].merge(parts.slice(1)).applyToMesh(mesh)
  mesh.material = material
  mesh.isPickable = false
  return mesh
}

export function crumb(hex: string) {
  const data = CreateSphereVertexData({diameter:1,segments:6})
  const xyz = data.positions!
  for (let i=0;i<xyz.length;i+=3) {
    const scale = 1+0.12*Math.sin(9*xyz[i]+12*xyz[i+1]-6*xyz[i+2])
    for (let j=i;j<i+3;j++) xyz[j] *= scale
  }
  return part(data,hex,0,0,0,0,0)
}

// Three courses of facets around a split block. Keep the same flaw
// pattern as the mason cuts back the high spots and squares the sides.
export function block(id:number,progress:number,width:number,height:number,depth:number) {
  const raw=1-progress
  const corners=[[-0.91,-1],[0.91,-1],[1,-0.91],[1,0.91],[0.91,1],[-0.91,1],[-1,0.91],[-1,-0.91]]
  const rings=[0,1,2,3].map(layer=>corners.map(([x,z],i)=>{
    const a=i*0.7854-2.7489
    const flaw=Math.sin(17*i+6.5*id+4*layer)
    const r=[0.79,1,0.86,0.59][layer]*(1+0.14*flaw)
    const u=x*progress+raw*(r*Math.cos(a)+0.09*(layer-1))
    const v=z*progress+raw*(r*Math.sin(a)-0.09*(layer-1))
    const y=[-1,-0.74+raw*(0.53+0.16*flaw),0.8+raw*(-0.44+0.27*flaw),1-raw*(0.18+0.18*flaw)][layer]
    return [u*width/2,y*height/2,v*depth/2]
  }))
  const positions:number[]=[], indices:number[]=[]
  function face(a:number[],b:number[],c:number[]) {
    const n=positions.length/3
    positions.push(...a,...b,...c)
    indices.push(n,n+1,n+2)
  }
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    for(let k=0;k<3;k++){
      const lo=rings[k], hi=rings[k+1]
      face(lo[i],lo[j],hi[j])
      face(lo[i],hi[j],hi[i])
    }
    face([0,-height/2,0],rings[0][j],rings[0][i])
    face([0,height/2,0],rings[3][i],rings[3][j])
  }
  const data=new VertexData()
  data.positions=positions
  data.indices=indices
  data.normals=[]
  VertexData.ComputeNormals(positions,indices,data.normals)
  return part(data,rockColor(id),0,0,0,0,0)
}
