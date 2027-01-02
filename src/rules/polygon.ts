import { tuning as t } from '../tuning.ts'
import type { Point } from './bed.ts'

export type Slab={vertices:Point[],height:number}
export type Laid=Point & {id:number,angle:number,vertices:Point[],rise?:number}
export const dot=(a:Point,b:Point)=>a.x*b.x+a.z*b.z
export const sub=(a:Point,b:Point)=>({x:a.x-b.x,z:a.z-b.z})
export const shift=(a:Point,b:Point,n:number)=>({x:a.x+b.x*n,z:a.z+b.z*n})
export const mag=(a:Point)=>Math.hypot(a.x,a.z)
export const turn=(a:Point)=>({x:-a.z,z:a.x})
export const unit=(a:Point)=>shift({x:0,z:0},a,1/mag(a))
export function at(v:Point[],p:Point,angle:number){
  const c=Math.cos(angle),s=Math.sin(angle)
  return v.map(a=>({x:p.x+c*a.x-s*a.z,z:p.z+c*a.z+s*a.x}))
}
export function box(w:number,h:number){
  return [{x:-w/2,z:-h/2},{x:w/2,z:-h/2},{x:w/2,z:h/2},{x:-w/2,z:h/2}]
}
export function range(v:Point[],axis:Point){
  const values=v.map(p=>dot(p,axis))
  const lo=Math.min(...values),hi=Math.max(...values)
  return {lo,hi,size:hi-lo}
}
export function dimensions(v:Point[]){
  const x=range(v,{x:1,z:0}),z=range(v,{x:0,z:1})
  return {width:x.size,length:z.size}
}
export function center(v:Point[]){
  const xs=v.map(a=>a.x),zs=v.map(a=>a.z)
  return at(v,{x:-(Math.min(...xs)+Math.max(...xs))/2,z:-(Math.min(...zs)+Math.max(...zs))/2},0)
}
export function areaOf(v:Point[]){
  return v.reduce((sum,p,i)=>sum+dot(turn(p),v[(i+1)%v.length]),0)/2
}
// A triangle's box centre may lie on an edge. A uniform prism bears
// its weight at the centroid of the face, even after a second cut.
export function centroid(v:Point[]){
  let x=0,z=0,area=0
  for(let i=0;i<v.length;i++){
    const a=v[i],b=v[(i+1)%v.length],k=a.x*b.z-b.x*a.z
    x+=(a.x+b.x)*k
    z+=(a.z+b.z)*k
    area+=k
  }
  return {x:x/(3*area),z:z/(3*area)}
}
export function edges(v:Point[]){
  return v.map((a,i)=>{
    const b=v[(i+1)%v.length],dir=unit(sub(b,a))
    return {a,b,dir,inward:turn(dir)}
  })
}
export const width=(v:Point[])=>Math.min(...edges(v).map(e=>range(v,e.inward).size))
export function contains(v:Point[],p:Point){
  for(let i=0;i<v.length;i++){
    const a=v[i], b=v[(i+1)%v.length]
    if((b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)<-1e-9) return false
  }
  return true
}
export function distance(v:Point[],p:Point){
  if(contains(v,p)) return 0
  let best=Infinity
  for(let i=0;i<v.length;i++){
    const a=v[i],b=v[(i+1)%v.length],dx=b.x-a.x,dz=b.z-a.z
    const length=Math.hypot(dx,dz),inv=1/length,ux=dx*inv,uz=dz*inv
    const d=Math.min(length,Math.max(0,(p.x-a.x)*ux+(p.z-a.z)*uz))
    best=Math.min(best,Math.hypot(a.x+ux*d-p.x,a.z+uz*d-p.z))
  }
  return best
}
export function overlap(a:Point[],b:Point[]){
  // Separating axes for counterclockwise convex outlines. Touching is legal.
  for(const v of [a,b]){
    const other=v===a?b:a
    for(let i=0;i<v.length;i++){
      const p=v[i],q=v[(i+1)%v.length]
      if(other.every(r=>(q.x-p.x)*(r.z-p.z)-(q.z-p.z)*(r.x-p.x)<=1e-9)) return false
    }
  }
  return true
}

function stream(seed:number,id:number){
  let state=seed^Math.imul(id+1,0x9e3779b1)
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
}

// Each fracture has its own size, corner cuts and face directions. Keep
// long faces for bedding against the next stone, even on seven-sided slabs.
function fracture(seed:number,id:number,layer:number) {
  const rand=stream(seed^Math.imul(layer+1,0x5a917863),id)
  const count=1+Math.floor(rand()*3), first=Math.floor(rand()*4)
  const corners=box(0.57+0.10*rand(),0.57+0.10*rand()).map(p=>({
    x:p.x*(0.86+0.25*rand()),z:p.z*(0.86+0.25*rand())}))
  const v=corners.flatMap((p,i)=>{
    if((i-first+4)%4>=count) return [p]
    return [3,1].map(k=>shift(p,sub(corners[(i+k)%4],p),0.14+0.28*rand()))
  })
  const diameter=Math.max(...v.flatMap(a=>v.map(b=>mag(sub(a,b)))))
  const scale=Math.max(t.slabMin/diameter,Math.min(1,t.slabMax/diameter))
  return center(v.map(p=>({x:p.x*scale,z:p.z*scale})))
}

export function layerCount(seed:number,id:number){
  return t.layersMin+Math.floor(stream(seed^0x6bca021d,id)()*(t.layersMax-t.layersMin+1))
}
export const roughHeight=(seed:number,id:number)=>layerCount(seed,id)*t.bedRise
export function layers(seed:number,id:number):Slab[]{
  return Array.from({length:layerCount(seed,id)},(_,i)=>({vertices:fracture(seed,id,i),height:t.bedRise}))
}
export type RawBlock=Slab & {layers:Slab[]}
export function rawBlock(seed:number,id:number,pieces=layers(seed,id)):RawBlock{
  return {vertices:rough(seed,id,pieces),height:pieces.reduce((h,p)=>h+p.height,0),layers:pieces}
}
export function rough(seed:number,id:number,pieces=layers(seed,id)){
  // The parent prism has the mean cross section and the combined
  // height. Its volume equals the sum of the layers before cutting.
  const v=fracture(seed,id,-1)
  const mean=pieces.reduce((s,p)=>s+areaOf(p.vertices),0)/pieces.length
  const scale=Math.sqrt(mean/areaOf(v))
  return v.map(p=>({x:p.x*scale,z:p.z*scale}))
}

// Intersect convex stone with a straight half-plane, preserving winding.
export function clip(v:Point[],origin:Point,n:Point,gap:number) {
  const out:Point[]=[]
  for(let i=0;i<v.length;i++){
    const p=v[i],q=v[(i+1)%v.length]
    const a=dot(sub(p,origin),n)-gap,b=dot(sub(q,origin),n)-gap
    if(a>=-1e-9) out.push(p)
    if(a*b<0 && Math.min(Math.abs(a),Math.abs(b))>1e-9) out.push(shift(p,sub(q,p),a/(a-b)))
  }
  return out
}

export function cut(v:Point[],facing:Point){
  if(!(mag(facing)>0)) return
  const n=unit(facing)
  const {lo,hi}=range(v,n)
  const half=(lo+hi)/2
  const origin=shift({x:0,z:0},n,half)
  const parts=[-1,1].map(sign=>center(clip(v,origin,{x:n.x*sign,z:n.z*sign},0)))
  if(parts.every(p=>p.length>=3 && width(p)>=t.cutMin-1e-8)) return parts
}
