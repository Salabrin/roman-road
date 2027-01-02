import {along,grass,standing,woody,type Limb,type Stem,type Tip} from './limbs.ts'
export {woody,bush,stems} from './limbs.ts'
import {planned} from './line.ts'
import { tuning as t } from '../tuning.ts'
import { patch, type Point } from './bed.ts'
import { cover } from './soil.ts'
import type { Road } from './road.ts'

export type Plant=Point & {size:number,cuts:number,limbs?:Limb[],crown?:boolean,flat?:boolean,stump?:boolean,pried?:boolean}
export type Bundle=Point & {id:number,kind:number,angle:number,flat:boolean,fall?:number,lift?:number,roots?:boolean,wood?:Stem[],origin?:Point,pivot?:Tip}
const near=(a:Point,b:Point,d:number)=>Math.hypot(a.x-b.x,a.z-b.z)<=d
export function rooted(a:Plant,q:Point){
  return !!(a.cuts || a.stump || a.crown) && near(a,q,a.stump?t.rootCore:a.size*t.rootRadius)
}
export const tangled=(r:Road,q:Point)=>r.brush.some(a=>near(a,q,t.brushRadius))

export function rootRing(r:Road,a:Plant,visit:(q:Point,dug:number)=>void){
  patch(a,t.roots,t.roots,(i,q)=>{
    if(!planned(r,q) || !near(a,q,t.roots) || near(a,q,t.rootCore)) return
    visit(q,Math.max(0,Math.min(1,(r.bed.depth[i]-cover(r,q))/t.firmDepth)))
  })
}
export function freeRoots(r:Road,a:Plant){
  let total=0, free=0
  rootRing(r,a,(_,dug)=>{total++;free+=dug})
  return free/Math.max(1,total)
}
export const canPull=(r:Road,a:Plant)=>a.stump && freeRoots(r,a)>=t.rootFree-(a.pried?t.rootAssist:0)

// Plan once against the uncut wood. Nicks are contacts too, so they
// suppress assistance, but only severed limbs predict movement.
export type SweepHit={
  plant:Plant,limb:Limb,crossed:Stem[],point:Tip,y:number,sever:boolean,whole:boolean
}
export function sweep(plants:Plant[],p:Point & {y?:number},from:Point,aimed?:number){
  const angle=Math.atan2(p.x-from.x,p.z-from.z),dx=Math.sin(angle),dz=Math.cos(angle)
  const target=aimed===undefined?undefined:plants[aimed]
  const nearby=plants.filter(a=>a.cuts && Math.abs(a.x-p.x)<2 && Math.abs(a.z-p.z)<2)
  // Aim a low stroke below the fork even while branches are standing.
  const base=target??((p.y??0)<.4?nearby.find(a=>near(a,p,.3)):undefined)
  const low=base&&woody(base)?.19:.085
  const height=Math.max(p.y??0,low*(base?.flat?.18:1))
  const centre={x:p.x,y:height,z:p.z}
  const candidates=[]
  for(const plant of nearby){
    const limbs=standing(plant),y=height/(plant.flat?.18:1)
    for(const limb of limbs){
      for(const stem of limb.wood){
        if(y<stem.a.y||y>=stem.b.y)continue
        const q=along(stem,y),point={x:plant.x+q.x,y:height,z:plant.z+q.z}
        const x=point.x-p.x,z=point.z-p.z
        candidates.push({plant,limb,stem,point,y,u:x*dz-z*dx,v:x*dx+z*dz})
      }
    }
  }
  const beyond=(v:number,r:number)=>v-Math.max(-r,Math.min(r,v))
  let du=0,dv=0,best=Infinity
  for(const {plant,stem,u,v} of candidates){
    const x=beyond(u,t.sliceRadius),z=beyond(v,t.bladeDepth)
    const length=Math.hypot(x,z),distance=length-stem.radius
    if(distance<=1e-9){du=dv=0;break}
    if(plant===target && distance<=t.hookAssist+1e-9 && distance<best){
      best=distance
      // Seat the edge over the wood when possible, never move farther
      // than the assist distance or change the height of the sweep.
      const fraction=Math.min(1,(distance+t.hookInset)/length,t.hookAssist/length)
      du=x*fraction
      dv=z*fraction
    }
  }
  const shifted=!!(du||dv)
  centre.x+=du*dz+dv*dx
  centre.z+=dv*dz-du*dx
  const hits=new Map<Limb,SweepHit>()
  for(const {plant,limb,stem,point,y,u,v} of candidates){
    if(shifted&&plant!==target)continue
    if(Math.hypot(beyond(u-du,t.sliceRadius),beyond(v-dv,t.bladeDepth))>stem.radius+1e-9)continue
    let hit=hits.get(limb)
    if(!hit){
      hit={plant,limb,crossed:[],point,y,whole:grass(plant),sever:true}
      hits.set(limb,hit)
    }
    hit.crossed.push(stem)
    if(stem===limb.wood[0])hit.whole=true
    if(limb.trunk&&limb.nick===undefined)hit.sever=false
  }
  // A guide is a visual suggestion only. Never add it to the strike.
  // Notching still shudders, with the same base pulse on the trunk.
  const contacts=[...hits.values()]
  const guide=target?.cuts&&!contacts.some(h=>h.sever)?nearestWood(target,centre):undefined
  return {centre,angle,shifted,hits:contacts,guide}
}
export type Sweep=ReturnType<typeof sweep>

function nearestWood(plant:Plant,p:Tip){
  const trunk=standing(plant).find(l=>l.trunk)
  if(trunk)return {plant,limb:trunk}
  let best=Infinity,nearest:Limb|undefined
  const scale=plant.flat?.18:1
  for(const limb of standing(plant))for(const {a,b,radius} of limb.wood){
    const x=p.x-plant.x-a.x,y=p.y-a.y*scale,z=p.z-plant.z-a.z
    const dx=b.x-a.x,dy=(b.y-a.y)*scale,dz=b.z-a.z
    const f=Math.max(0,Math.min(1,(x*dx+y*dy+z*dz)/(dx*dx+dy*dy+dz*dz||1)))
    const distance=Math.hypot(x-dx*f,y-dy*f,z-dz*f)-radius
    if(distance<best){best=distance;nearest=limb}
  }
  return nearest&&{plant,limb:nearest}
}

export function cuttingCues(plan:Sweep){
  if(plan.guide&&!plan.hits.length)return [{kind:'guide',plant:plan.guide.plant,wood:plan.guide.limb.wood}] as const
  return plan.hits.map(({plant,limb,sever,whole,crossed,y})=>({
    kind:sever?'cut' as const:'notch' as const,plant,
    wood:!whole?crossed:sever?cutWood(plant,limb).filter(s=>s.b.y>y):limb.wood
  }))
}

// A cut through the trunk carries all remaining branches. Keep the
// trunk first so the cut face stays the pivot of the single bundle.
export function cutWood(a:Plant,l:Limb){
  return l.trunk?[...l.wood,...standing(a).filter(b=>b!==l).flatMap(b=>b.wood)]:l.wood
}

export function sever(r:Road,{hits,angle}:Sweep){
  const dx=Math.sin(angle),dz=Math.cos(angle)
  for(const {plant:a,limb:l,crossed,y,whole,sever} of hits){
    const limbs=standing(a),tuft=grass(a)
    if(!sever){
      l.nick=y
      continue
    }
    delete l.nick
    const wood:Stem[]=[],keep:Stem[]=[]
    for(const s of cutWood(a,l)){
      if(whole&&s.a.y>=y)wood.push(s)
      else if((tuft||crossed.includes(s))&&s.a.y<=y&&s.b.y>y){
        const at=along(s,y),original=s.original??{a:s.a,b:s.b,leaf:s.leaf}
        wood.push({...s,a:at,original})
        if(y>s.a.y)keep.push({...s,b:at,leaf:0,original})
      }else keep.push(s)
    }
    const low=l.trunk||y<=(woody(a)?t.forkCut:t.lowCut)
    if(l.trunk)limbs.splice(0,limbs.length,l)
    if(low||!keep.length){
      limbs.splice(limbs.indexOf(l),1)
      if(l.trunk)a.stump=true
      if(tuft)a.crown=true
    }else l.wood=keep
    a.cuts=limbs.length
    const pivot=wood[0].a
    const fall=l.trunk&&wood.length>1?angle:undefined
    r.brush.push({id:r.nextBundle++,kind:a.size,flat:false,angle,fall,wood,pivot,
      origin:{x:a.x,z:a.z},x:a.x+pivot.x+dx*t.brushFall,z:a.z+pivot.z+dz*t.brushFall})
  }
}
export function cut(r:Road,a:Plant,p:Point & {y?:number},from:Point){
  sever(r,sweep([a],p,from,0))
}
export function disturb(r:Road,p:Point,radius:number,ram:boolean){
  let changed=false
  for(const a of r.brush) if(a.fall===undefined&&near(p,a,radius+t.brushRadius)){
    changed=true
    if(ram) a.flat=true
    else {
      const angle=Math.atan2(a.x-p.x,a.z-p.z)
      a.x+=t.brushShift*Math.sin(angle)
      a.z+=t.brushShift*Math.cos(angle)
    }
  }
  if(changed)stackBrush(r)
}
export function bulk(a:Bundle){
  if(a.roots)return t.armCapacity
  return a.kind===t.plants[2].size?t.branchBulk:t.stemBulk
}
export const carriedBulk=(r:Road)=>r.armful.reduce((n,p)=>n+bulk(p),0)
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)

// Preview and pickup use the same stable ordering, including ties in a heap.
export function selection(r:Road,p:Point,from?:Point){
  const pieces:Bundle[]=[]
  let refused:Bundle|undefined,room=t.armCapacity-carriedBulk(r)
  const candidates=r.brush.filter(a=>a.fall===undefined&&near(a,p,t.gatherRadius)&&
    (!from||near(a,from,t.reach))).sort((a,b)=>dist(a,p)-dist(b,p)||b.id-a.id)
  for(const a of candidates){
    if(bulk(a)>room){refused??=a;continue}
    room-=bulk(a)
    pieces.push(a)
  }
  return {pieces,refused}
}
export function armfulAt(r:Road,p:Point,from?:Point){return selection(r,p,from).pieces}

// Keep the actual pieces. Each lies on the highest earlier piece below
// its footprint and settles again if a supporting piece is removed.
export function stackBrush(r:Road){
  for(let i=0;i<r.brush.length;i++){
    const a=r.brush[i]
    if(a.lift===undefined)continue
    a.lift=0
    for(let j=0;j<i;j++){
      const b=r.brush[j]
      if(near(a,b,t.brushRadius))a.lift=Math.max(a.lift,(b.lift??0)+t.brushLayer*(b.flat?.2:Math.sqrt(bulk(b))))
    }
  }
}
export function gather(r:Road,p:Point,from?:Point){
  if(r.stack.length||r.block.carried||r.dragging||r.gatherWait>0)return false
  const a=armfulAt(r,p,from)[0]
  if(!a)return false
  r.armful.push(a)
  r.brush.splice(r.brush.indexOf(a),1)
  r.gatherWait=t.gatherMs
  stackBrush(r)
  return true
}
export function discard(r:Road,from:Point,p:Point){
  if(!r.armful.length || !Number.isFinite(from.x+from.z+p.x+p.z)) return false
  const angle=Math.atan2(p.x-from.x,p.z-from.z)
  const d=Math.min(t.brushCast,dist(p,from)),n=r.armful.length
  for(const [i,a] of r.armful.splice(0).entries()){
    const spread=Math.min(d,t.brushSpread)*Math.sqrt(i/n),turn=a.id*2.4
    const x=d*Math.sin(angle)+spread*Math.sin(turn),z=d*Math.cos(angle)+spread*Math.cos(turn)
    const k=t.brushCast/Math.max(t.brushCast,Math.hypot(x,z))
    r.brush.push({...a,flat:false,lift:0,angle:angle+.65*Math.sin(turn),x:from.x+k*x,z:from.z+k*z})
  }
  stackBrush(r)
  return true
}
