import { surfaceHeight } from './surface.ts'
import { stoneMesh } from './mineral.ts'
import {standing,type Stem} from '../rules/limbs.ts'
import {foliage,type Section} from './plants.ts'
import { rockScale } from '../rules/supply.ts'
import type { Boulder } from '../rules/supply.ts'
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { tuning as t } from '../tuning.ts'
import { type Road } from '../rules/road.ts'
import { stoneFace } from './masonry.ts'
import { box, shape, taper } from './shapes.ts'

export type Target = {
  kind: 'tablet'|'pole'|'poles'|'bundle'|'gate'|'paved' | 'boulder' | 'ground' | 'clump' | 'brush' | 'stump' | 'exposed' | 'loose' | 'open' | 'block' | 'sand'
  index: number
}

export function landscape(material:StandardMaterial,road:Road){
  const parts=[box('#87ad60',0,-0.75,t.length/2,500,0.25,500)]
  for(const {x,z,dir,h} of road.line.houses){
    const side=Math.sign(x)
    parts.push(box('#ecc791',x,h/2,z,3.6,h,4),box('#ae5236',x,h+.33,z,4,.66,4.4),
      box('#684134',x,.96,z-dir*2,1.05,1.92,.06),box('#6b5041',x+side,h*.68,z-dir*2,.6,.75,.08))
  }
  shape(material,...parts).isPickable=true
}

export function drawEmbedded(material:StandardMaterial,s:Road['buried'][number],road:Road){
  const mesh=stoneMesh(material,stoneFace(road,s.id))
  mesh.rotationQuaternion=Quaternion.RotationAxis(Vector3.Forward(),s.tilt)
  mesh.position.set(s.x,s.y,s.z)
  mesh.metadata={kind:'exposed',index:s.id} satisfies Target
  mesh.isPickable=true
  return mesh
}

export function drawLoose(material: StandardMaterial, stone: Road['loose'][number], road:Road, embedded?:Mesh) {
  const mesh=embedded??stoneMesh(material,stoneFace(road,stone.id))
  mesh.rotationQuaternion ??= Quaternion.Identity()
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
export function drawPlant(material: StandardMaterial, road: Road, id: number) {
  const meshes: Mesh[] = []
  function add(mesh: Mesh, kind: Target['kind'], index = 0, x = 0, z = 0) {
    mesh.position.set(x, 0, z)
    mesh.metadata = { kind, index } satisfies Target
    mesh.isPickable = true
    meshes.push(mesh)
    return mesh
  }
  const i=id,a=road.plants[i]
  if(a.stump){
    const parts=[taper('#694126',0,0.016,0,0.31,0.2,0.43),taper('#ffe3a3',0,0.235,0,0.21,0.16,0.02)]
    for(let k=0;k<7;k++) parts.push(taper(a.pried?'#b07c48':'#573920',0.16,-0.025,0,0.055,0.10,0.37,1.17).transform(Matrix.RotationY(k*0.91)))
    add(shape(material,...parts),'stump',i,a.x,a.z)
  }
  if(a.crown){
    const parts=[taper('#948141',0,.04,0,.19,.13,.09),taper('#ead68c',0,.084,0,.13,.12,.012)]
    for(let k=0;k<9;k++)parts.push(taper('#ae843d',.083,.014,0,.014,.04,.16,1.13).transform(Matrix.RotationY(k*.70)))
    add(shape(material,...parts),'clump',i,a.x,a.z)
  }
  const limbs=standing(a)
  if(limbs.length){
    const sections:Section[]=[],notches=new Map<Stem,number>()
    for(const l of limbs)if(l.nick!==undefined)notches.set(l.wood[0],l.nick)
    const data=foliage(a.size,limbs.flatMap(l=>l.wood),undefined,sections,notches)
    const plant=add(shape(material,data),'clump',i,a.x,a.z)
    plant.metadata.sections=sections
    if(a.flat)plant.scaling.y=.18
  }
  return meshes
}

export function drawPaver(material:StandardMaterial,road:Road,s:Road['paving'][number]){
  const mesh=stoneMesh(material,stoneFace(road,s.id))
  mesh.isPickable=true
  mesh.metadata={kind:'paved',index:s.id}
  mesh.rotation.y=-s.angle
  mesh.position.set(s.x,(s.rise??0)-t.firmDepth+t.bedRise-road.slabs.get(s.id)!.height/2,s.z)
  mesh.computeWorldMatrix(true)
  return mesh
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
  const meshes=new Map<number,{mesh:Mesh,at:number,thrown:boolean}>()
  function draw(now:number,from?:Vector3){
    for(const [id,{mesh}] of meshes) if(!r.brush.some(a=>a.id===id)){
      mesh.dispose()
      meshes.delete(id)
    }
    for(const a of r.brush){
      let obj=meshes.get(a.id)
      if(!obj){
        const mesh=shape(material,...(a.roots?roots():[foliage(a.kind,a.wood!,a.pivot)]))
        mesh.metadata={kind:'brush',index:a.id}
        mesh.isPickable=true
        obj={mesh,at:now,thrown:!!from}
        meshes.set(a.id,obj)
      }
      const {mesh}=obj
      const p=obj.thrown?1:Math.min(1,(now-obj.at)/390)
      const fall=a.fall??a.angle
      const dir=new Vector3(Math.sin(fall),0,Math.cos(fall))
      let angle=Math.PI/2
      const pivot=a.pivot,base=a.origin
      const dest=new Vector3(a.x,surfaceHeight(r,a.x,a.z),a.z)
      if(a.wood&&pivot){
        // Tip until the mean branch lies level. A fixed quarter-turn
        // leaves steeply slanting branches apparently standing up.
        let rise=0,run=0
        for(const {b} of a.wood){
          rise+=b.y-pivot.y
          run+=dir.x*(b.x-pivot.x)+dir.z*(b.z-pivot.z)
        }
        if(a.fall===undefined)angle=Math.atan2(rise,run)
        let low=0
        for(const s of a.wood)for(const q of [s.a,s.b])
          low=Math.min(low,Math.cos(angle)*(q.y-pivot.y)-Math.sin(angle)*(dir.x*(q.x-pivot.x)+dir.z*(q.z-pivot.z))-s.radius)
        dest.y-=low
        if(a.fall===undefined)dest.subtractInPlace(dir.scale(.21))
      }else dest.y+=.13
      dest.y+=a.lift??0
      const rotation=Quaternion.RotationAxis(Vector3.Up(),a.angle-fall)
        .multiply(Quaternion.RotationAxis(new Vector3(dir.z,0,-dir.x),angle))
      if(a.fall!==undefined&&a.wood&&pivot){
        // The crown rests on the highest contact even across a bank.
        for(const s of a.wood){
          const q=new Vector3(s.b.x-pivot.x,s.b.y-pivot.y,s.b.z-pivot.z).applyRotationQuaternion(rotation)
          dest.y=Math.max(dest.y,surfaceHeight(r,a.x+q.x,a.z+q.z)-q.y+s.radius)
        }
      }
      const origin=base&&pivot?new Vector3(base.x+pivot.x,pivot.y,base.z+pivot.z):dest
      mesh.position.copyFrom(Vector3.Lerp(origin,dest,p*p))
      if(!obj.thrown&&!a.roots&&a.kind!==t.plants[0].size&&p<.5){
        const kick=.057*Math.sin(4*Math.PI*p)*(1-2*p)
        mesh.position.x-=dir.z*kick
        mesh.position.z+=dir.x*kick
      }
      mesh.rotationQuaternion=Quaternion.Slerp(Quaternion.Identity(),rotation,p*p)
      mesh.scaling.y=a.flat?.2:1
      mesh.computeWorldMatrix(true)
    }
  }
  return {draw,meshes}
}
