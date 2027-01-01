import {tuning as t} from '../tuning.ts'
import {at,box,contains,dot,edges,mag,overlap,shift,sub,turn,unit} from './polygon.ts'
import type {Point} from './bed.ts'
import type {Road} from './road.ts'

export function houses(end:number){
  return [-1,1].flatMap(dir=>[-1,1].flatMap(side=>[0,1,2].map(i=>{
    const x=side*(4.1+i*3.8),z=(dir>0?end:0)+dir*(6+i)
    return {x,z,dir,h:3+i%2,poly:at(box(3.6,4),{x,z},0)}
  })))
}
export type Stretch={id:number,a:Point,b:Point,poly:Point[],length:number}
export function contract(end:number){
  return {end, houses:houses(end), accepted:false,closed:false,revision:0,
    nodes:[{x:0,z:0}] as Point[],missing:-1,poles:0,bundles:[] as (Point & {count:number})[],
    stretches:[] as Stretch[],dug:new Set<number>(),length:0,paved:0,coins:0,elapsed:0,
    phase:'work' as 'work'|'cart'|'summary',travel:0,laid:0}
}
export function planned(r:Road,p:Point){
  return r.line.stretches.some(s=>contains(s.poly,p))
}
export function borders(r:Road){
  return r.line.stretches.flatMap(s=>edges(s.poly).filter((_,i)=>
    i%2 || (i===0?s.id===0||s.id===r.line.missing+1:s.id===r.line.nodes.length-2||s.id===r.line.missing-2)))
}
const half=t.width/2
// Adjacent roads share the same bisecting section. The projection of
// its half-vector on either stretch's perpendicular is exactly half-width.
function layout(nodes:Point[]){
  const dirs=nodes.slice(1).map((p,i)=>unit(sub(p,nodes[i])))
  const cross=nodes.map((p,i)=>{
    const n=turn(dirs[i]??dirs[i-1]),m=i&&dirs[i]?turn(dirs[i-1]):n
    const offset=shift(n,m,1)
    const scale=half/(1+dot(n,m))
    return [shift(p,offset,scale),shift(p,offset,-scale)]
  })
  return dirs.map((_,id)=>{
    const a=nodes[id], b=nodes[id+1]
    return {id,a,b,length:mag(sub(a,b)),poly:[...cross[id],cross[id+1][1],cross[id+1][0]]}
  })
}
export function preview(r:Road,p:Point){
  const l=r.line, nodes=l.nodes.slice(),i=l.missing<0?nodes.length:l.missing
  const end={x:0,z:l.end}
  const snap=i>=nodes.length-1 && mag(sub(end,p))<=t.reach
  nodes[i]=snap?end:{x:p.x,z:p.z}
  const a=nodes[i-1],b=nodes[i],length=mag(sub(a,b))
  const spans=nodes.slice(1).map((v,k)=>sub(v,nodes[k]))
  const valid=spans.every((v,j)=>mag(v)>=t.minStretch-1e-8 &&
    (!j||dot(unit(v),unit(spans[j-1]))>=Math.cos(t.maxBend)-1e-8))
  const stretches=valid?layout(nodes):[]
  const legal=l.accepted && (!l.closed||l.missing>=0) && valid && stretches.every(({poly},j)=>
    poly.every(q=>Math.abs(q.x)<=t.walkX && q.z>=t.walkStart && q.z<=t.length+t.walkPast) &&
    !l.houses.some(h=>overlap(h.poly,poly)) &&
    !stretches.slice(0,Math.max(0,j-1)).some(s=>overlap(s.poly,poly)))
  return {legal,nodes,stretches,a,b,length,i,snap}
}
function measure(r:Road){
  const l=r.line
  l.revision++
  l.length=l.stretches.reduce((v,s)=>v+s.length,0)
  l.closed=l.missing<0 && l.nodes.at(-1)!.z===l.end && l.nodes.at(-1)!.x===0
}
export type Survey={tool:'hands'} & ({target:'accept'|'poles'}|{target:'unplant'|'bundle',id:number}|
  {target:'plant'|'leave',point:Point})
export function survey(r:Road,o:Survey){
  const l=r.line
  if(o.target==='accept'){
    if(l.accepted)return false
    l.accepted=true
    return true
  }
  if(!l.accepted || r.block.carried || r.stack.length || r.armful.length)return false
  if(o.target==='leave'){
    if(!l.poles)return false
    l.bundles.push({x:o.point.x,z:o.point.z,count:l.poles})
    l.poles=0
  }else if(o.target==='bundle'){
    if(l.poles || !l.bundles[o.id])return false
    l.poles=l.bundles.splice(o.id,1)[0].count
  }else if(o.target==='poles'){
    if(l.poles||l.closed)return false
    l.poles=t.bundle
  }else if(o.target==='plant'){
    if(!l.poles)return false
    const proposal=preview(r,o.point)
    if(!proposal.legal)return false
    l.nodes=proposal.nodes
    l.missing=-1
    l.stretches=proposal.stretches
    l.poles--
    measure(r)
  }else if(o.target==='unplant'){
    const i=o.id
    if(l.poles||l.missing>=0||!l.nodes[i]||!i||l.dug.has(i)||l.dug.has(i-1))return false
    l.poles=1
    if(i===l.nodes.length-1){
      l.nodes.pop()
      l.stretches=l.nodes.length>1?layout(l.nodes):[]
    }else{
      l.missing=i
      l.stretches=l.stretches.filter(s=>s.id!==i&&s.id!==i-1)
    }
    measure(r)
  }
  return true
}
export function cartAt(r:Road){
  let d=r.line.travel
  for(const s of r.line.stretches){
    if(d<=s.length || s===r.line.stretches.at(-1)){
      const dir=unit(sub(s.b,s.a))
      return {...shift(s.a,dir,d),yaw:Math.atan2(dir.x,dir.z)}
    }
    d-=s.length
  }
}
