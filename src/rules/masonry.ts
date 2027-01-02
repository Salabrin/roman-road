import type {Road} from './road.ts'
import {tuning as t} from '../tuning.ts'
import {rockScale,type Boulder} from './supply.ts'
import {cover,ground} from './soil.ts'
import {step,type Point} from './bed.ts'
import {centroid,dot,box,at,cut,edges,range,unit,clip,shift,mag,type Slab} from './polygon.ts'
import {timbers,railEdge} from './cradle.ts'

const X={x:1,z:0},Z={x:0,z:1}

function cutCentres(piece:Slab,n:Point){
  const span=range(piece.vertices,n)
  const origin=shift({x:0,z:0},n,(span.lo+span.hi)/2)
  return [-1,1].map(sign=>{
    const v=clip(piece.vertices,origin,{x:sign*n.x,z:sign*n.z},0)
    const x=range(v,X),z=range(v,Z)
    return {x:(x.lo+x.hi)/2,z:(z.lo+z.hi)/2}
  })
}
export function mason(b:Boulder,firstId:number){
  return {x:b.x-Math.sign(b.x)*1.75,y:0,z:b.z-2.05,
    load:null as number|null,carried:false,hits:0,crack:null as Point|null,next:firstId,
    axis:Z,offset:0}
}
export function blockAt(r:Road,p:Point){
  const b=r.block
  return !b.carried && timbers.some(a=>Math.abs(p.x-b.x-a.x)<=a.w/2 && Math.abs(p.z-b.z-a.z)<=a.d/2)
}
export function blockSite(r:Road,p:Point){
  let lo=Infinity,hi=-Infinity
  for(const a of timbers){
    const x=p.x+a.x,z=p.z+a.z,w=a.w/2,d=a.d/2
    if(!(Math.abs(x)+w<=t.walkX && z-d>=t.walkStart && z+d<=t.length+t.walkPast))return
    const touches=(o:Point,radius:number)=>Math.hypot(Math.max(0,Math.abs(o.x-x)-w),Math.max(0,Math.abs(o.z-z)-d))<radius
    if(r.plants.some(o=>o.cuts && touches(o,o.size*t.rootRadius)) ||
      r.boulders.some(o=>touches(o,rockScale(o)*t.boulderRadius)))return
    const nx=Math.ceil(a.w/step),nz=Math.ceil(a.d/step)
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const q={x:x-w+a.w*i/nx,z:z-d+a.d*j/nz}
      const y=ground(r,q)+cover(r,q)
      lo=Math.min(lo,y)
      hi=Math.max(hi,y)
      if(hi-lo>t.blockTolerance)return
    }
  }
  if(r.physics.inTimbers(p,hi).length)return
  return {x:p.x,y:hi,z:p.z}
}
export const blockCorners=(r:Road)=>timbers.map(a=>at(box(a.w,a.d),{x:r.block.x+a.x,z:r.block.z+a.z},0))

// Keep the player's axis whenever possible. Search both ways in the same
// increments as Q/E, also testing exact edge axes for very narrow chips.
function cuttingAxis(piece:Slab,facing:Point){
  if(!(mag(facing)>0))return
  const v=piece.vertices,axis=unit(facing)
  if(cut(v,axis))return axis
  const candidates=edges(v).flatMap(e=>[e.dir,e.inward])
  for(let i=1;i*t.turn<=Math.PI/2;i++)candidates.push(...[-1,1].map(k=>at([axis],{x:0,z:0},k*i*t.turn)[0]))
  const along=(p:Point)=>p.x*axis.x+p.z*axis.z
  const best=candidates.map(p=>along(p)<0?{x:-p.x,z:-p.z}:p)
    .sort((a,b)=>along(b)-along(a)).find(p=>cut(v,p))
  if(!best)return
  // Refine the near edge of the legal interval.
  let no=axis,yes=best
  for(let i=0;i<18;i++){
    const mid=unit(shift(no,yes,1))
    if(cut(v,mid))yes=mid
    else no=mid
  }
  return yes
}

// The origin is at the fixed back face. Only the front recedes. The
// centre below is for the collision prism, never an animated feed.
function placement(r:Road,id:number,hits:number,n:Point,offset:number){
  const b=r.block,piece=r.slabs.get(id),stone=piece??r.raw.get(id)!
  const vertices=stone.vertices,base=b.y+t.blockHeight
  const height=stone.height-hits*t.bedRise
  const section=range(vertices,X)
  const tilt=piece?0:-Math.PI/2
  const span=piece?range(vertices,n):undefined
  // The same cut can sit either way round. Turn the heavier side
  // inward, putting the mass over real wood before the first blow.
  const middle=span?(span.lo+span.hi)/2:0
  const direction=piece&&dot(centroid(vertices),n)>middle?-1:1
  const yaw=piece?-Math.atan2(n.x*direction,n.z*direction):0
  const line=b.z+railEdge-.005
  const x=b.x+(piece?offset-at(cutCentres(piece,n),{x:0,z:0},-yaw)[direction>0?0:1].x:t.railLength/2-stone.height)
  const z=span?line-direction*middle:b.z
  const y=base+(piece?height/2:section.hi)
  const centre={x:piece?x:x+height/2,y,z}
  const front=x+height
  const top=base+(piece?height:section.size)
  const seam=piece?{x,y:top,z:line}:{x:front-t.bedRise,y:top,z:b.z+vertices.reduce((a,b)=>a.x<b.x?a:b).z}
  return {id,piece,vertices,height,x,y,z,yaw,tilt,direction,front,centre,base,seam}
}
export type Stock=ReturnType<typeof placement>
export function stock(r:Road){
  const b=r.block
  return placement(r,b.load!,b.hits,b.axis,b.offset)
}

export function offerLoad(r:Road,facing:Point=Z){
  const b=r.block,id=r.held
  if(id===null || b.carried || b.load!==null)return
  const piece=r.slabs.get(id)
  const axis=piece?cuttingAxis(piece,facing):X
  if(!axis)return
  const blockers=new Set<number>()
  for(const offset of piece?[-t.railLength*.34,t.railLength*.34]:[0]){
    const s=placement(r,id,0,axis,offset)
    const occupied=r.physics.inStock(s)
    if(!occupied.length)return {axis,offset,blockers:[]}
    for(const k of occupied)blockers.add(k)
  }
  return {axis,offset:0,blockers:[...blockers]}
}
export function load(r:Road,facing?:Point){
  const plan=offerLoad(r,facing)
  if(!plan||plan.blockers.length)return false
  const b=r.block
  b.axis=plan.axis
  b.offset=plan.offset
  b.load=r.stack.pop()!
  b.hits=0
  b.crack=null
  r.physics.stock(stock(r))
  return true
}

export function strike(r:Road,timeMs:number){
  const b=r.block,id=b.load
  if(id===null || r.held!==null || !Number.isFinite(timeMs) || timeMs<r.ready.hammer)return false
  if(!b.crack)b.crack=b.axis
  else{
    const s=stock(r)
    r.physics.stock()
    if(s.piece){
      const halves=cut(s.vertices,b.crack)!
      const centres=at(cutCentres(s.piece,b.crack),s,-s.yaw)
      for(const [k,sign] of [-1,1].entries()){
        const p=centres[k]
        const part=b.next++
        r.slabs.set(part,{vertices:halves[k],height:s.height})
        r.physics.across(part,p,s.base,s.yaw,sign*s.direction)
      }
      r.slabs.delete(id)
      b.load=null
    }else{
      const parts=r.raw.get(id)!.layers
      const part=b.next++
      r.slabs.set(part,parts[b.hits++])
      r.physics.peel(part,s)
      if(b.hits===parts.length-1){
        const last=b.next++
        r.slabs.set(last,parts[b.hits])
        r.physics.stand(last,stock(r))
        b.load=null
      }else r.physics.stock(stock(r))
    }
    b.crack=null
    if(b.load===null)b.hits=0
  }
  r.ready.hammer=timeMs+t.hammerMs
  return true
}
