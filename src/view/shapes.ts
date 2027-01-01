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

// The same rings are used in the hand, on the ground and on the road.
export function block(id:number,vertices:{x:number,z:number}[],height:number,raw=false,split=false) {
  // The parent prism shares both caps with the physics shape. Only
  // split slabs have a decorative bevel.
  const rings=raw?[-1,1].map(sign=>vertices.map(p=>[p.x,sign*height/2,p.z])):
    [0,1,2,3].map(layer=>vertices.map(({x,z},i)=>{
      const flaw=Math.sin(17*i+6.5*id+4*layer)
      const r=[0.96,1,1,0.971+0.017*flaw][layer]
      const y=[-1,-0.83,0.82,1][layer]
      return [x*r,y*height/2,z*r]
    }))
  const positions:number[]=[], indices:number[]=[],colors:number[]=[]
  const tone=Color3.FromHexString(raw?rockColor(id):['#aaa59d','#99968f','#bdb6a6','#8d8981','#a49f97','#b1aba1','#958f88'][id%7])
  function face(a:number[],b:number[],c:number[],value:number) {
    const n=positions.length/3
    positions.push(...a,...b,...c)
    indices.push(n,n+1,n+2)
    for(let i=0;i<3;i++) colors.push(tone.r*value,tone.g*value,tone.b*value,1)
  }
  for(let i=0;i<vertices.length;i++){
    const j=(i+1)%vertices.length
    for(let k=0;k<rings.length-1;k++){
      const lo=rings[k], hi=rings[k+1]
      const value=raw?1:k===2?0.76:0.66
      face(lo[i],lo[j],hi[j],value)
      face(lo[i],hi[j],hi[i],value)
    }
    function cap(a:number[],b:number[],side:number,light:number){
      const y=side*height/2,centre=[0,y,0]
      if(raw&&(!split||side<0)){face(centre,a,b,light);return}
      const q=[(a[0]+b[0])/3,y-side*(.004+.009*Math.abs(Math.sin(id+i*12))),(a[2]+b[2])/3]
      face(centre,a,q,light);face(a,b,q,light*.96);face(b,centre,q,light*.93)
    }
    cap(rings[0][j],rings[0][i],-1,.7)
    cap(rings.at(-1)![i],rings.at(-1)![j],1,1)
  }
  const data=new VertexData()
  data.positions=positions
  data.indices=indices
  data.uvs=new Float32Array(positions.length/3*2)
  data.colors=colors
  data.normals=[]
  VertexData.ComputeNormals(positions,indices,data.normals)
  return data
}
