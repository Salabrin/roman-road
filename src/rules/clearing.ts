import {planned} from './line.ts'
import { tuning as t } from '../tuning.ts'
import { patch, type Point } from './bed.ts'
import { cover } from './soil.ts'
import type { Road } from './road.ts'

export type Plant=Point & {size:number,cuts:number,severed?:number,flat?:boolean,stump?:boolean,pried?:boolean}
export type Bundle=Point & {id:number,kind:number,angle:number,flat:boolean,roots?:boolean}
const near=(a:Point,b:Point,d:number)=>Math.hypot(a.x-b.x,a.z-b.z)<=d
export const woody=(p:Plant)=>p.size===t.plants[2].size
export const bush=(p:Plant)=>p.size===t.plants[1].size
export function stems(p:Plant){
  if(!p.cuts) return []
  if(!bush(p)) return [{x:p.x,z:p.z,bit:1}]
  return Array.from({length:t.plants[1].cuts},(_,i)=>{
    const a=i*2*Math.PI/t.plants[1].cuts
    return {x:p.x+Math.sin(a)*t.bushSpread,z:p.z-Math.cos(a)*t.bushSpread,bit:1<<i}
  }).filter(s=>!((p.severed??0)&s.bit))
}
export function rooted(a:Plant,q:Point){
  return !!(a.cuts || a.stump) && near(a,q,a.stump?t.rootCore:a.size*t.rootRadius)
}
export const tangled=(r:Road,q:Point)=>r.brush.some(a=>near(a,q,t.brushRadius))

export function freeRoots(r:Road,a:Plant){
  let total=0, free=0
  patch(a,t.roots,t.roots,(i,q)=>{
    if(!planned(r,q) || !near(a,q,t.roots) || near(a,q,t.rootCore)) return
    total++
    free+=Math.max(0,Math.min(1,(r.bed.depth[i]-cover(r,q))/t.firmDepth))
  })
  return free/Math.max(1,total)
}
export const canPull=(r:Road,a:Plant)=>a.stump && freeRoots(r,a)>=t.rootFree-(a.pried?t.rootAssist:0)

export function cut(r:Road,a:Plant,p:Point,from:Point){
  const angle=Math.atan2(p.x-from.x,p.z-from.z)
  for(const s of stems(a)){
    if(!near(p,s,t.sliceRadius)) continue
    a.cuts--
    if(woody(a)){
      if(a.cuts) continue
      a.stump=true
    }
    a.severed=(a.severed??0)|s.bit
    r.brush.push({id:r.nextBundle++,kind:a.size,flat:false,angle,
      x:s.x+Math.sin(angle)*t.brushFall,z:s.z+Math.cos(angle)*t.brushFall})
  }
}
export function disturb(r:Road,p:Point,radius:number,ram:boolean){
  for(const a of r.brush) if(near(p,a,radius+t.brushRadius)){
    if(ram) a.flat=true
    else {
      const angle=Math.atan2(a.x-p.x,a.z-p.z)
      a.x+=t.brushShift*Math.sin(angle)
      a.z+=t.brushShift*Math.cos(angle)
    }
  }
}
export function gather(r:Road,p:Point){
  if(r.stack.length || r.block.carried) return false
  const pieces=r.brush.filter(a=>near(a,p,t.gatherRadius))
  if(!pieces.length) return false
  r.armful.push(...pieces)
  r.brush=r.brush.filter(a=>!pieces.includes(a))
  return true
}
export function discard(r:Road,from:Point,p:Point){
  if(!r.armful.length || !Number.isFinite(from.x+from.z+p.x+p.z)) return false
  const angle=Math.atan2(p.x-from.x,p.z-from.z)
  const d=Math.min(t.brushCast,Math.hypot(p.x-from.x,p.z-from.z))
  for(const a of r.armful.splice(0)){
    const turn=angle+0.12*Math.sin(a.id*5)
    r.brush.push({...a,flat:false,angle:turn,x:from.x+d*Math.sin(turn),z:from.z+d*Math.cos(turn)})
  }
  return true
}
