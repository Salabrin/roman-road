import {tuning as t} from '../tuning.ts'
import type {Point} from './bed.ts'
import type {Road} from './road.ts'
import type {Bundle} from './clearing.ts'
import {obstacles} from './limbs.ts'
import {box,distance} from './polygon.ts'
import {blockCorners} from './masonry.ts'
import {projectLoose} from './paving.ts'
import {rockScale} from './supply.ts'

export type Drag={id:number,feet:Point,reach:number}
type Disc=Point & {radius:number}
const gap=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.z-q.z)
export function grip(r:Road,id:number,from:Point){
  const a=r.brush.find(b=>b.id===id)
  if(!a||a.fall===undefined||r.armful.length||r.stack.length||r.block.carried||
    !(gap(a,from)<=t.reach))return false
  r.dragging={id,feet:{x:from.x,z:from.z},reach:Math.max(t.gripLength,gap(a,from))}
  return true
}

// The trunk end is the pivot. Tip the wood through a quarter turn along
// the original fall, then turn the entire flat silhouette with the drag.
export function silhouette(a:Bundle){
  const c=Math.cos(a.fall!),s=Math.sin(a.fall!),base=a.pivot!
  const discs:Disc[]=[]
  for(const stem of a.wood!){
    const side=(p:Point)=>(p.x-base.x)*c-(p.z-base.z)*s
    const x=side(stem.a),z=stem.a.y-base.y
    const dx=side(stem.b)-x,dz=stem.b.y-stem.a.y
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.065))
    for(let i=0;i<=n;i++)discs.push({x:x+dx*i/n,z:z+dz*i/n,radius:Math.max(stem.radius+.025,i===n?stem.leaf:0)})
  }
  return discs
}

function pose(a:Point,angle:number,discs:Disc[]){
  const s=Math.sin(angle),c=Math.cos(angle)
  return discs.map(d=>({x:a.x+d.x*c+d.z*s,z:a.z-d.x*s+d.z*c,radius:d.radius}))
}

// The short steps in walkStep bound both translation and rotation.
// Compare clearance separately for each obstacle. A fall may already
// overlap its stump or a neighbour. Only allow it to get farther out.
function snags(r:Road,a:Bundle,point:Point,angle:number){
  const discs=silhouette(a),before=pose(a,a.angle,discs),after=pose(point,angle,discs)
  const near=(p:Point)=>gap(p,point)<3.2
  function contact(clearance:(p:Point)=>number){
    let next=0
    for(const d of after)next=Math.min(next,clearance(d)-d.radius)
    if(next>=0)return false
    let old=0
    for(const d of before)old=Math.min(old,clearance(d)-d.radius)
    return next<old-1e-8
  }
  const circle=(p:Point,radius:number)=>contact(d=>gap(d,p)-radius)
  for(const plant of r.plants){
    if(!near(plant))continue
    for(const disc of obstacles(plant))if(circle(disc,disc.radius))return true
  }
  for(const rock of r.boulders)if(near(rock)&&circle(rock,t.boulderRadius*rockScale(rock)))return true
  for(const h of r.line.houses)if(gap(h,point)<5&&contact(d=>distance(h.poly,d)))return true
  if(near(r.block))for(const v of blockCorners(r))if(contact(d=>distance(v,d)))return true
  for(const stone of r.loose)if(near(stone)){
    const outline=stone.vertices??r.slabs.get(stone.id)?.vertices??box(stone.width,stone.length)
    const v=projectLoose(stone,outline)
    if(contact(d=>distance(v,d)))return true
  }
  for(const b of r.buried)if(b.exposure&&near(b)){
    const v=projectLoose({...b,rotation:{x:0,y:0,z:Math.sin(b.tilt/2),w:Math.cos(b.tilt/2)}},b.vertices)
    if(contact(d=>distance(v,d)))return true
  }
  return false
}

export function follow(r:Road,feet:Point){
  const drag=r.dragging!,a=r.brush.find(b=>b.id===drag.id)!
  const length=gap(feet,a)
  if(length<=drag.reach){
    drag.reach=Math.max(t.gripLength,length)
    return true
  }
  // Draw the end in gradually on the first few walking steps, never
  // snap a distant trunk through the ground to meet the hand.
  const reach=Math.min(drag.reach,Math.max(t.gripLength,drag.reach-gap(feet,drag.feet)*.45))
  const pull=length-reach
  const x=(feet.x-a.x)/length,z=(feet.z-a.z)/length
  const point={x:a.x+x*pull,z:a.z+z*pull}
  // The far end lags the grip like a trailer. Walking back toward
  // the grip slackens the pull and lets the player circle a snag.
  // A leading crown has to turn even when pulled exactly along its
  // axis. Cap the turn at one radian per metre until it trails.
  const s=Math.sin(a.angle),c=Math.cos(a.angle),cross=z*s-x*c
  const turn=x*s+z*c>0?(cross< -1e-8?-1:1):cross
  const angle=a.angle+pull*turn
  if(snags(r,a,point,angle))return false
  drag.reach=reach
  Object.assign(a,point,{angle})
  return true
}
