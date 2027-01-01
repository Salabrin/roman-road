import type { Road } from '../rules/road.ts'
import type { Point } from '../rules/bed.ts'
import { surfaceHeight } from './surface.ts'
import { pavedAt } from '../rules/paving.ts'
import type { Flight } from '../rules/soil.ts'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { tuning as t } from '../tuning.ts'
import { box, crumb, shape, taper } from './shapes.ts'

const fraction = (x: number) => Math.min(1, Math.max(0, x))

export function earth(material: StandardMaterial, camera: FreeCamera, road: Road) {
  // All the little clods of each colour share one geometry buffer.
  const crumbs = ['#9a5733','#814329'].map(color => shape(material,crumb(color)))
  for (const mesh of crumbs) mesh.setEnabled(false)
  const flights: { start: number, duration: number, bits: Mesh[], update: (p: number) => void }[] = []
  const airborne = new Map<Flight, { mesh:Mesh, from:Vector3, arc:number }>()
  function throwing() {
    for(const [f,a] of airborne) if (!road.soil.flights.includes(f)) {
      a.mesh.dispose()
      airborne.delete(f)
    }
    for(const f of road.soil.flights) {
      if (f.age<0) continue
      let a=airborne.get(f)
      if (!a) {
        const mesh=crumbs[airborne.size%2].clone('throw')
        mesh.setEnabled(true)
        mesh.isPickable=false
        const from=Vector3.TransformCoordinates(new Vector3(-0.36,0.53,1.53),camera.getWorldMatrix())
        a={mesh,from,arc:t.throwHeight*(0.94+0.04*(airborne.size%t.throwCount))}
        airborne.set(f,a)
      }
      const {mesh,from}=a
      const u=f.age/f.duration
      const end=surfaceHeight(road,f.x,f.z)
      mesh.position.set(from.x+(f.x-from.x)*u,from.y+(end-from.y)*u+4*u*(1-u)*a.arc,from.z+(f.z-from.z)*u)
      mesh.rotation.set(6*u,f.z,3*u)
      mesh.scaling.setAll(Math.cbrt(f.volume)*0.78)
    }
  }
  // Cosmetic debris reuses a bounded set of meshes. Each lump follows
  // an arc, rolls along the drawn soil, and remembers its resting height.
  const clods: { mesh: Mesh, start: number, move: (age: number) => boolean }[] = []
  function scatter(start: number, point: Point, seed: number) {
    const draw = () => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0
      return seed/4294967296
    }
    const y = surfaceHeight(road,point.x,point.z)
    for (let i=0;i<t.localClods;i++) {
      const angle = 2*Math.PI*(i+draw())/t.localClods
      const size = 0.033+0.055*draw(), radius = 0.36+0.33*draw()
      const dx = Math.sin(angle)*radius, dz = Math.cos(angle)*radius
      const arc = 0.19+draw()*0.23, flight = 255+draw()*160
      const mesh = clods.length === t.maxClods ? clods.shift()!.mesh : crumbs[i%2].clone('clod')
      mesh.setEnabled(true)
      let rest: number | undefined
      clods.push({mesh,start,move(age) {
        const u = fraction(age/flight), roll = fraction((age-flight)/220)
        const distance = u*0.82+0.18*roll*(2-roll)
        const x = point.x+dx*distance, z = point.z+dz*distance
        const ground = surfaceHeight(road,x,z)
        if (roll===1) rest ??= ground
        const fade = fraction((t.clodLifeMs-age)/760)
        if (!fade || (rest!==undefined && (Math.abs(ground-rest)>0.002 || pavedAt(road,{x,z})))) return false
        mesh.position.set(x,Math.max(ground,y+(ground-y)*u+4*arc*u*(1-u))+size*0.32*fade,z)
        mesh.rotation.set(angle+4*distance,angle,2*distance)
        mesh.scaling.set(size*fade,size*0.85*fade,size*1.23*fade)
        return true
      }})
    }
  }
  function dust(start: number, at: Vector3, hard: boolean, mining = false) {
    const strength = hard ? 1.65 : 0.66
    const bits = Array.from({ length: Math.round(t.dustCount * strength) }, (_, i) =>
      shape(material, taper(mining ? (i % 2 ? '#6b6870' : '#dedad2') : (i % 2 ? '#d99c62' : '#efc28b'), 0, 0, 0, t.dustSize, t.dustSize * 0.63, t.dustSize)))
    flights.push({ start, duration: t.dustMs, bits, update(p) {
      bits.forEach((bit, i) => {
        const angle = 2 * Math.PI * i / bits.length
        const r = (mining ? 0.02 : t.ramWidth * (hard ? 0.8 : 0.57)) + t.dustRadius * strength * p * (0.75 + 0.22 * Math.sin(i * 5))
        const y = mining && i % 2 ? 1.2 * p - 1.7 * p * p : t.dustSize + p * t.dustHeight * strength
        bit.position.set(at.x + r * Math.cos(angle), at.y + y, at.z + r * Math.sin(angle))
        bit.rotation.z = i + p
        bit.scaling.setAll((1 - p) * (1 + 0.35 * Math.cos(i)))
      })
    } })
  }
  function chips(start:number,at:Vector3,normal:Vector3){
    dust(start,at,false,true)
    const bits=Array.from({length:11},(_,i)=>shape(material,
      taper(i%3 ? '#c4c3bc':'#696876',0,0,0,0.087,0.015,0.13,0,4)))
    flights.push({start,duration:t.chipMs,bits,update(p){
      bits.forEach((bit,i)=>{
        const angle=i*2.4
        const v=new Vector3(Math.cos(angle),0.32+(i%5)*0.19,Math.sin(angle))
        v.addInPlace(normal.scale(0.56+Math.abs(Vector3.Dot(normal,v))))
        bit.position.copyFrom(at).addInPlace(v.scale(p*0.49))
        bit.position.y-=p*p*0.65
        bit.rotation.set(i+p*8,angle,p*12)
        bit.scaling.setAll((1-p*p)*(0.51+0.21*(i%4)))
      })
    }})
  }
  function cutPlant(start:number,at:Point & {size:number},size:number){
    const woody=at.size===t.plants[2].size
    const low=at.size===t.plants[0].size
    const bits=Array.from({length:12},(_,i)=>shape(material,
      taper(woody && i%4===0?'#915c32':low?'#b2ad36':i%2?'#618830':'#456930',0,0,0,0.125,0.026,0.35,0,5)))
    flights.push({start,duration:520,bits,update(p){
      bits.forEach((bit,i)=>{
        const a=i*2.4
        const d=(0.2+0.62*p)*size
        const x=at.x+d*Math.cos(a),z=at.z+d*Math.sin(a)
        const y=size*(woody?1.02:low?0.31:0.56)*(1-p*p)+0.48*p*(1-p)
        bit.position.set(x,surfaceHeight(road,x,z)+y,z)
        bit.rotation.set(p*5+i,a,p*6)
        bit.scaling.setAll(size*Math.min(1,4*(1-p)))
      })
    }})
  }
  function puff(start:number,at:Point,dig:boolean){
    const y=surfaceHeight(road,at.x,at.z)
    const bits=Array.from({length:7},(_,i)=>shape(material,crumb(i%2?'#e7b97e':'#b37a48')))
    flights.push({start,duration:t.dustMs,bits,update(p){
      bits.forEach((bit,i)=>{
        const a=2*Math.PI*i/bits.length
        const d=0.025+p*(dig?0.13:0.18)
        const h=dig ? 0.1+0.36*p-0.44*p*p : 0.03+0.09*Math.sin(p*Math.PI)
        bit.position.set(at.x+d*Math.sin(a),y+h,at.z+d*Math.cos(a))
        bit.rotation.x=p*5+i
        bit.scaling.setAll((0.055+0.015*(i%3))*(1-p))
      })
    }})
  }
  function animate(now: number) {
    throwing()
    for (let i=clods.length-1;i>=0;i--) if (!clods[i].move(now-clods[i].start)) {
      clods[i].mesh.dispose()
      clods.splice(i,1)
    }
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i]
      const p = fraction((now - f.start) / f.duration)
      f.update(p)
      if (p < 1) continue
      for (const bit of f.bits) bit.dispose()
      flights.splice(i, 1)
    }
  }
  function mark(start:number,at:Vector3,stone:boolean,sparks:boolean,normal:Vector3){
    const bits=[shape(material,box(stone?'#ece4c9':'#5e3921',0,0,0,0.245,0.007,0.012,0),
      box(stone?'#6e6760':'#ba8552',0.045,0,-0.025,0.16,0.006,0.008))]
    const line=bits[0]
    line.position.copyFrom(at).addInPlace(normal.scale(0.012))
    line.rotationQuaternion=Quaternion.FromUnitVectorsToRef(Vector3.Up(),normal,Quaternion.Identity())
    flights.push({start,duration:1800,bits,update(p){line.scaling.setAll(Math.min(1,5-5*p))}})
    if(!sparks) return
    const embers=Array.from({length:9},(_,i)=>shape(material,box(i%2?'#fff9bc':'#ffae36',0,0,0,0.015,0.104,0.017)))
    flights.push({start,duration:245,bits:embers,update(p){
      embers.forEach((m,i)=>{
        const a=i*2.4
        m.position.copyFrom(at).addInPlace(new Vector3(Math.cos(a)*p,1.8*p-1.7*p*p,Math.sin(a)*p).scale(0.68))
        m.rotation.z=-Math.cos(a)
        m.scaling.setAll(1-p)
      })
    }})
  }
  return { mark,chips, cutPlant, scatter, dust, puff, animate }
}
