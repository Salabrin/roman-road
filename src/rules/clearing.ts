import {along,grass,standing,woody,type Limb,type Stem,type Tip} from './limbs.ts'
export {woody,bush,stems} from './limbs.ts'
import {planned} from './line.ts'
import { tuning as t } from '../tuning.ts'
import { patch, type Point } from './bed.ts'
import { cover } from './soil.ts'
import type { Road } from './road.ts'

export type Plant=Point & {size:number,cuts:number,limbs?:Limb[],crown?:boolean,flat?:boolean,stump?:boolean,pried?:boolean}
export type Bundle=Point & {id:number,kind:number,angle:number,flat:boolean,roots?:boolean,wood?:Stem[],origin?:Point,pivot?:Tip}
const near=(a:Point,b:Point,d:number)=>Math.hypot(a.x-b.x,a.z-b.z)<=d
export function rooted(a:Plant,q:Point){
  return !!(a.cuts || a.stump || a.crown) && near(a,q,a.stump?t.rootCore:a.size*t.rootRadius)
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

// Sweep across the aim at the height struck. A severed parent brings
// its forks with it. A cut above a fork leaves its siblings standing.
export function cut(r:Road,a:Plant,p:Point & {y?:number},from:Point){
  const limbs=standing(a)
  if(!limbs.length)return
  const angle=Math.atan2(p.x-from.x,p.z-from.z),dx=Math.sin(angle),dz=Math.cos(angle)
  const tree=woody(a),tuft=grass(a)
  const trunk=tree&&limbs.length===1
  const floor=trunk?.19:tree?.4:.085
  const y=Math.max(floor,p.y??floor)
  const hits=limbs.flatMap(l=>{
    if(l.trunk&&!trunk)return []
    const crossed:Stem[]=[]
    let dist=Infinity
    for(const s of l.wood){
      if(y<s.a.y||y>=s.b.y)continue
      const q=along(s,y),x=a.x+q.x-p.x,z=a.z+q.z-p.z
      if(Math.abs(x*dz-z*dx)>t.sliceRadius+s.radius || Math.abs(x*dx+z*dz)>t.bladeDepth+s.radius)continue
      crossed.push(s)
      dist=Math.min(dist,Math.hypot(x,z))
    }
    return crossed.length?[{l,crossed,dist}]:[]
  })
  if(tree)hits.sort((a,b)=>a.dist-b.dist).splice(1)
  for(const {l,crossed} of hits){
    if(crossed.some(s=>s.radius>.04)&&(l.nick===undefined||Math.abs(l.nick-y)>.12)){
      l.nick=y
      continue
    }
    delete l.nick
    const wood:Stem[]=[],keep:Stem[]=[]
    const whole=crossed.includes(l.wood[0])||tuft
    for(const s of l.wood){
      if(whole&&s.a.y>=y)wood.push(s)
      else if((tuft||crossed.includes(s))&&s.a.y<=y&&s.b.y>y){
        const at=along(s,y),original=s.original??{a:s.a,b:s.b,leaf:s.leaf}
        wood.push({...s,a:at,original})
        if(y>s.a.y)keep.push({...s,b:at,leaf:0,original})
      }else keep.push(s)
    }
    const low=y<=(trunk?t.stumpCut:tree?t.forkCut:t.lowCut)
    if(low||!keep.length){
      limbs.splice(limbs.indexOf(l),1)
      if(l.trunk)a.stump=true
      if(tuft)a.crown=true
    }else l.wood=keep
    a.cuts=limbs.length
    const pivot=wood[0].a
    r.brush.push({id:r.nextBundle++,kind:a.size,flat:false,angle,wood,pivot,
      origin:{x:a.x,z:a.z},x:a.x+pivot.x+dx*t.brushFall,z:a.z+pivot.z+dz*t.brushFall})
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
