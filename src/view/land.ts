import { surfaceHeight } from './surface.ts'
import { stoneMesh } from './mineral.ts'
import { stems,bush,woody } from '../rules/clearing.ts'
import { rockScale } from '../rules/supply.ts'
import type { Boulder } from '../rules/supply.ts'
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { tuning as t } from '../tuning.ts'
import { span } from '../rules/bed.ts'
import { type Road } from '../rules/road.ts'
import { stoneFace } from './masonry.ts'
import { box, shape, taper } from './shapes.ts'

export type Target = {
  kind: 'paved' | 'boulder' | 'ground' | 'clump' | 'brush' | 'stump' | 'exposed' | 'loose' | 'open' | 'block' | 'sand'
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
  // Exposed sides at open joints show soil, not the green top of the verge.
  for(const side of [-1,1]) shape(material,box('#735037',side*(half+0.002),-0.12,end/2,0.007,0.24,end))
  shape(material, ...parts).isPickable = true
  const terrain = shape(material, ...open)
  terrain.isPickable = true
  terrain.metadata = { kind: 'open', index: 0 } satisfies Target
}

export function drawLoose(material: StandardMaterial, stone: Road['loose'][number], road:Road) {
  const mesh=stoneMesh(material,stoneFace(road,stone.id))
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

export function roots(){
  return [taper('#684123',0,0.21,0,0.31,0.2,0.49),taper('#f3c580',0,0.46,0,0.21,0.2,0.02),
    ...Array.from({length:6},(_,k)=>taper('#8d5c31',0.16,-0.05,0,0.027,0.09,0.4,1.05).transform(Matrix.RotationY(k*1.05)))]
}
export function foliage(size:number,seed:number){
  const parts=[]
  const weed=size===t.plants[0].size, woody=size===t.plants[2].size
  if(woody) {
    parts.push(taper('#684733',0,0.46,0,0.27,0.14,1.03),
      taper('#885535',0.13,0.53,0,0.14,0.09,0.62,-0.66),
      taper('#70432d',-0.15,0.63,-0.04,0.14,0.09,0.55,0.73))
  }
  const count=weed?19:woody?7:12
  for(let i=0;i<count;i++){
    const m=Matrix.RotationY(i*2.4+seed)
    const r=0.5+0.5*Math.sin(seed+i*12.1)
    if(weed){
      const y=0.19+0.08*r,x=0.08+0.3*(i%4)/3
      parts.push(taper(['#a6ae42','#7e9930','#c9b94d'][i%3],x,y,0,0.117,0.01,y*2.55,-x*1.68,4).transform(m))
      if(i%4===0) parts.push(taper('#e5c363',x*1.75,y*2,0,0.06,0.027,0.16,-x,5).transform(m))
    }else{
      const x=i===0?0:0.19+0.19*r
      const y=(woody?0.84:0.32)+(i===0?0.28:0.14*(1-r))
      const shade=woody?['#274f37','#36663f','#43733e']:['#55862b','#689735','#407936']
      parts.push(taper(shade[i%3],x,y-0.11,0,0.24,0.51,0.32,-x,7).transform(m),
        taper(woody?'#548147':'#83a937',x+0.045,y+0.11,0,0.52,0.18,0.23,-x,7).transform(m))
    }
  }
  return parts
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
    if(!here(a)) return
    if(a.stump){
      const parts=[taper('#694126',0,0.016,0,0.31,0.2,0.43),taper('#e9b878',0,0.235,0,0.21,0.16,0.02)]
      for(let k=0;k<7;k++) parts.push(taper(a.pried?'#b07c48':'#573920',0.15,-0.08,0,0.055,0.10,0.41,1.17).transform(Matrix.RotationY(k*0.91)))
      add(shape(material,...parts),'stump',i,a.x,a.z)
    }
    for(const s of stems(a)){
      const parts=foliage(a.size,i+s.bit)
      if(bush(a)) parts.push(taper('#7f6137',0,0.18,0,0.09,0.05,0.4))
      if(woody(a)) for(let k=a.cuts;k<t.plants[2].cuts;k++) parts.push(taper('#f4c078',0,0.24+k*0.038,0,0.254,0.246,0.028,0.1))
      const plant=add(shape(material,...parts),'clump',i,s.x,s.z)
      plant.scaling.setAll(bush(a)?0.52:a.size)
      if(a.flat) plant.scaling.y*=0.18
    }
  })
  for (const s of road.buried) if (here(s)) {
    const rock = add(stoneMesh(material, stoneFace(road,s.id)), 'exposed', s.id, s.x, s.z)
    rock.position.y = s.y
    rock.rotation.z = s.tilt
  }
  for (const s of road.paving) if (here(s)) {
    const mesh=add(stoneMesh(material,stoneFace(road,s.id)), 'paved', s.id, s.x, s.z)
    mesh.rotation.y=-s.angle
    mesh.position.y=(s.rise??0)-t.firmDepth+t.bedRise-road.slabs.get(s.id)!.height/2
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
  const mesh = stoneMesh(material, ...parts)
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

// Bundle positions and obstruction live in the rules. Only the short
// trip from the severed stem (or the hands) is interpolated here.
export function branches(material:StandardMaterial,r:Road){
  const meshes=new Map<number,{mesh:Mesh,at:number,from?:Vector3}>()
  return (now:number,from?:Vector3)=>{
    for(const [id,{mesh}] of meshes) if(!r.brush.some(a=>a.id===id)){
      mesh.dispose()
      meshes.delete(id)
    }
    for(const a of r.brush){
      let obj=meshes.get(a.id)
      if(!obj){
        const mesh=shape(material,...(a.roots?roots():foliage(a.kind,a.id)))
        mesh.metadata={kind:'brush',index:a.id}
        mesh.isPickable=true
        obj={mesh,at:now,from}
        meshes.set(a.id,obj)
      }
      const {mesh}=obj
      const p=Math.min(1,(now-obj.at)/390)
      const scale=a.kind===t.plants[2].size?0.83:0.55
      const angle=a.angle
      const y=surfaceHeight(r,a.x,a.z)
      const centre=new Vector3(a.x,y+(a.flat?0.035:0.115),a.z)
      const axis=new Vector3(Math.sin(angle),0,Math.cos(angle))
      mesh.position.copyFrom(centre.subtract(axis.scale(scale*(a.roots?0.15:a.kind>1?0.75:0.37))))
      mesh.rotation.set(1.49*p*p,angle,0)
      mesh.scaling.set(scale,scale,scale*(a.flat?0.17:0.59))
      if(obj.from && p<1){
        mesh.position.copyFrom(Vector3.Lerp(obj.from,mesh.position,p))
        mesh.position.y+=1.65*p*(1-p)
        mesh.rotation.x+=Math.PI*2*(1-p)
      }
      mesh.computeWorldMatrix(true)
    }
  }
}
