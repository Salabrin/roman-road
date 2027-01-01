import { tuning as t } from '../tuning.ts'
import type { Point } from './bed.ts'

export type Slab={vertices:Point[],height:number}
export type Laid=Point & {id:number,angle:number,vertices:Point[]}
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
function center(v:Point[]){
  const xs=v.map(a=>a.x),zs=v.map(a=>a.z)
  return at(v,{x:-(Math.min(...xs)+Math.max(...xs))/2,z:-(Math.min(...zs)+Math.max(...zs))/2},0)
}
export function areaOf(v:Point[]){
  return v.reduce((sum,p,i)=>sum+dot(turn(p),v[(i+1)%v.length]),0)/2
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
  for(const {a,b,dir} of edges(v)){
    const d=Math.min(mag(sub(a,b)),Math.max(0,dot(sub(p,a),dir)))
    best=Math.min(best,mag(sub(shift(a,dir,d),p)))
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

// Unequal chords of an ellipse stay convex even for short fracture faces.
// Each parent has its own aspect and grain direction.
export function rough(seed:number,id:number){
  const rand=stream(seed,id)
  const count=5+Math.floor(rand()*3),angle=Math.PI*rand()
  const a=(t.slabMin+(t.slabMax-t.slabMin)*(0.35+0.65*rand()))/2,b=a*(0.8+0.24*rand())
  // Some fractures follow two long crossing planes. Clip one to three
  // of their corners, retaining broad faces that can mate with an edge.
  const angular=()=>{
    const corners=box(a*1.74,b*1.77).map(p=>({
      x:p.x*(0.84+0.31*rand()),z:p.z*(0.84+0.31*rand())}))
    const first=Math.floor(rand()*4)
    return corners.flatMap((p,i)=>{
      if((i-first+4)%4>=count-4) return [p]
      return [3,1].map(k=>shift(p,sub(corners[(i+k)%4],p),0.17+0.26*rand()))
    })
  }
  const v=id%2===0?angular():at(Array.from({length:count},(_,i)=>{
    const phase=(i+0.45*(rand()-0.5))*Math.PI*2/count
    return {x:a*Math.cos(phase),z:b*Math.sin(phase)}
  }),{x:0,z:0},angle)
  const diameter=Math.max(...v.flatMap(a=>v.map(b=>mag(sub(a,b)))))
  const scale=Math.max((t.slabMin+0.012)/diameter,Math.min(1,(t.slabMax-0.008)/diameter))
  return center(v.map(p=>({x:p.x*scale,z:p.z*scale})))
}
export function layers(seed:number,id:number):Slab[]{
  const rand=stream(seed^0x6bca021d,id)
  const count=t.layersMin+Math.floor(rand()*(t.layersMax-t.layersMin+1))
  const stone=rough(seed,id)
  const volume=areaOf(stone)*t.stoneHeight/count
  return Array.from({length:count},()=>{
    const x=0.975+0.03*rand(),z=0.975+0.03*rand()
    const vertices=stone.map(p=>({x:p.x*x,z:p.z*z}))
    return {vertices,height:volume/areaOf(vertices)}
  })
}

export function cut(v:Point[],facing:Point){
  if(!(mag(facing)>0)) return
  const n=unit(facing)
  const {lo,hi}=range(v,n)
  const half=(lo+hi)/2
  const parts=[-1,1].map(sign=>{
    const poly:Point[]=[]
    for(let i=0;i<v.length;i++){
      const p=v[i],q=v[(i+1)%v.length]
      const a=(dot(p,n)-half)*sign,b=(dot(q,n)-half)*sign
      if(a>=-1e-9) poly.push(p)
      if(a*b<0 && Math.min(Math.abs(a),Math.abs(b))>1e-9) poly.push(shift(p,sub(q,p),a/(a-b)))
    }
    return center(poly)
  })
  if(parts.every(p=>p.length>=3 && width(p)>=t.cutMin-1e-8)) return parts
}
