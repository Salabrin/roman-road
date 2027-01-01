import type { Road } from './road.ts'
import { tuning as t } from '../tuning.ts'
import { rockScale, type Boulder } from './supply.ts'
import { cover, ground } from './soil.ts'
import { step, type Point } from './bed.ts'
import { box, at, cut, layers, edges, shift, type Slab } from './polygon.ts'

export function mason(b:Boulder,firstId:number){
  return {x:b.x-Math.sign(b.x)*1.75,y:0,z:b.z-2.05,
    load:null as number|null,carried:false,hits:0,next:firstId}
}

export function blockAt(r:Road,p:Point){
  const b=r.block
  return !b.carried && Math.max(Math.abs(p.x-b.x),Math.abs(p.z-b.z))<=t.blockWidth/2
}
export function blockSite(r:Road,p:Point){
  const h=t.blockWidth/2
  if(!(Math.abs(p.x)<=t.walkX && p.z>=t.walkStart && p.z<=t.length+t.walkPast)) return
  const touches=(a:Point,d:number)=>Math.hypot(Math.max(0,Math.abs(a.x-p.x)-h),Math.max(0,Math.abs(a.z-p.z)-h))<d
  if(r.plants.some(a=>a.cuts && touches(a,a.size*t.rootRadius)) ||
    r.boulders.some(b=>touches(b,rockScale(b)*t.boulderRadius)) ||
    r.loose.some(s=>touches(s,Math.hypot(s.width,s.length)/2))) return
  let lo=Infinity,hi=-Infinity
  const n=Math.ceil(t.blockWidth/step)
  for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){
    const q={x:p.x-h+t.blockWidth*i/n,z:p.z-h+t.blockWidth*j/n}
    const y=ground(r,q)+cover(r,q)
    lo=Math.min(lo,y)
    hi=Math.max(hi,y)
    if(hi-lo>t.blockTolerance) return
  }
  return {x:p.x,y:hi,z:p.z}
}
export const blockCorners=(r:Road)=>at(box(t.blockWidth,t.blockWidth),r.block,0)

export function load(r:Road){
  const b=r.block,id=r.held
  if(id===null || b.carried || b.load!==null) return false
  const piece=r.slabs.get(id)
  // Do not strand a final chip on the block.
  if(piece && !edges(piece.vertices).some(e=>cut(piece.vertices,e.dir) || cut(piece.vertices,e.inward))) return false
  b.load=id
  b.hits=0
  r.stack.pop()
  return true
}

function release(r:Road,s:Slab){
  const b=r.block,id=b.next++
  r.slabs.set(id,s)
  // Prefer a clear side. Fall onto the existing pile if surrounded.
  const sites=[0,1,-1,2].map(k=>({x:Math.cos(k*Math.PI/2),z:Math.sin(k*Math.PI/2)}))
    .map(dir=>({dir,p:shift(b,dir,t.blockWidth)}))
    .filter(({p})=>Math.abs(p.x)<=t.walkX+t.blockWidth && !r.boulders.some(a=>Math.hypot(a.x-p.x,a.z-p.z)<t.boulderRadius*rockScale(a)+t.stoneLength/2))
  const count=(p:Point)=>r.loose.filter(s=>Math.hypot(s.x-p.x,s.z-p.z)<t.stoneLength).length
  const {dir,p}=sites.sort((a,b)=>count(a.p)-count(b.p))[0]
  r.physics.eject(id,p,b.y+t.blockHeight,dir)
}

export function strike(r:Road,timeMs:number,facing:Point){
  const b=r.block,id=b.load
  if(id===null || r.held!==null || !Number.isFinite(timeMs) || timeMs<r.ready.hammer) return false
  const piece=r.slabs.get(id)
  if(piece){
    const halves=cut(piece.vertices,facing)
    if(!halves) return false
    for(const vertices of halves) release(r,{vertices,height:piece.height})
    r.slabs.delete(id)
    b.load=null
  }else{
    const parts=r.raw.get(id)?.layers??layers(r.seed,id)
    if(b.hits) release(r,parts[b.hits-1])
    if(++b.hits>parts.length) b.load=null
  }
  if(b.load===null) b.hits=0
  r.ready.hammer=timeMs+t.hammerMs
  return true
}
