import type { Road } from './road.ts'
import { tuning as t } from '../tuning.ts'
import { rockScale, type Boulder } from './supply.ts'
import { cover, ground } from './soil.ts'
import { step, type Point } from './bed.ts'
import { box, at, cut, edges, range, unit, clip, shift, type Slab } from './polygon.ts'

export function mason(b:Boulder,firstId:number){
  return {x:b.x-Math.sign(b.x)*1.75,y:0,z:b.z-2.05,
    load:null as number|null,carried:false,hits:0,crack:null as Point|null,next:firstId}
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
  b.crack=null
  b.load=id
  b.hits=0
  r.stack.pop()
  return true
}

// Rotate the long axis onto X. Each fresh end projects a little past
// the bench so the detached layer's centre of mass clears the lip.
export function stock(r:Road){
  const b=r.block,id=b.load!
  const piece=r.slabs.get(id),stone=piece??r.raw.get(id)!
  const height=stone.height-b.hits*t.bedRise
  const x=range(stone.vertices,{x:1,z:0})
  const lip=b.x+t.blockWidth/2+t.overhangCentre
  const y=b.y+t.blockHeight
  const seam=lip-t.bedRise/2
  return {id,vertices:stone.vertices,height,piece,lip,seam,
    x:piece?b.x:lip+t.bedRise/2-height/2,y:y+(piece?height/2:x.hi),
    z:b.z+(piece?0:(b.hits%2?1:-1)*t.feedSide),
    top:y+(piece?height:x.size)}
}

function release(r:Road,s:Slab,p:Point,tip:boolean){
  const b=r.block,id=b.next++
  r.slabs.set(id,s)
  r.physics.part(id,p,b.y+t.blockHeight,tip)
}

export function strike(r:Road,timeMs:number,facing:Point){
  const b=r.block,id=b.load
  if(id===null || r.held!==null || !Number.isFinite(timeMs) || timeMs<r.ready.hammer) return false
  const piece=r.slabs.get(id)
  if(!b.crack){
    const n=piece?unit(facing):{x:1,z:0}
    if(piece&&!cut(piece.vertices,n))return false
    b.crack=n
  }else{
    if(piece){
      const n=b.crack,span=range(piece.vertices,n)
      const origin=shift({x:0,z:0},n,(span.lo+span.hi)/2)
      const halves=cut(piece.vertices,n)!
      for(const [k,sign] of [-1,1].entries()){
        const axis={x:sign*n.x,z:sign*n.z}
        const v=clip(piece.vertices,origin,axis,0)
        const x=range(v,{x:1,z:0}),z=range(v,{x:0,z:1})
        const p=shift({x:b.x+(x.lo+x.hi)/2,z:b.z+(z.lo+z.hi)/2},axis,.008)
        release(r,{vertices:halves[k],height:piece.height},p,false)
      }
      r.slabs.delete(id)
      b.load=null
    }else{
      const parts=r.raw.get(id)!.layers
      release(r,parts[b.hits],{x:stock(r).lip,z:stock(r).z},true)
      if(++b.hits===parts.length)b.load=null
    }
    b.crack=null
    if(b.load===null)b.hits=0
  }
  r.ready.hammer=timeMs+t.hammerMs
  return true
}
