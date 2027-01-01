// Run with node scripts/bed-work.ts. Ordinary taps, no charge time.
// Work a naturally clear metre on the direct line, throwing to the west.
import {apply,advance,start,type Order} from '../src/rules/road.ts'
import {patch,type Point} from '../src/rules/bed.ts'
import {at,box} from '../src/rules/polygon.ts'
import {readiness} from '../src/rules/paving.ts'
import {tuning as t} from '../src/tuning.ts'

const r=start(42),centre={x:0,z:37.5}
let timeMs=0
function play(order:Order,ms=0){
  if(!apply(r,order))throw Error(JSON.stringify(order))
  advance(r,ms)
  timeMs+=ms
}
for(const target of ['accept','poles'] as const)play({tool:'hands',target})
for(const z of [0,10,20,30,t.gateDistance])play({tool:'hands',target:'plant',point:{x:0,z}})
play({tool:'hands',target:'leave',point:{x:0,z:0}})
const from=(p:Point)=>({x:p.x+1.4,z:p.z})
const grid:{p:Point,i:number}[]=[]
patch(centre,.5,.5,(i,p)=>grid.push({i,p}))
const aims=grid.map(({p})=>p).sort((a,b)=>distance(a,centre)-distance(b,centre))
function distance(a:Point,b:Point){return Math.hypot(a.x-b.x,a.z-b.z)}
// Two loads per aim. Overlap the ragged margins and cover all the way
// to the perimeter so that the cut does not slump back into the square.
let digs=0,blows=0
const nx=Math.ceil(1/(.72*t.digLength)),nz=Math.ceil(1/(.72*t.digWidth))
function dig(point:Point){
  play({tool:'spade',timeMs,point,from:from(point)},t.strokeMs)
  digs++
}
for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const point={x:centre.x+(i+.5)/nx-.5,z:centre.z+(j+.5)/nz-.5}
  dig(point)
  dig(point)
}
for(;;){
  const open=grid.find(({i})=>r.bed.depth[i]<t.firmDepth)
  if(!open)break
  if(digs>50)throw Error('digging stalled')
  dig(open.p)
}
// Aim ordinary blows where the most unfinished samples are in range.
for(;;){
  const todo=grid.filter(({i})=>r.bed.firmness[i]<1)
  if(!todo.length)break
  if(blows>20)throw Error('ramming stalled')
  let best=-1,point=centre
  for(const a of aims){
    const score=todo.filter(({p})=>distance(a,p)<=t.ramWidth/2).length
    if(score>best){best=score;point=a}
  }
  play({tool:'rammer',timeMs,point,holdMs:0},t.ramBeatMs)
  blows++
}
const check=readiness(r,at(box(1,1),centre,0))
if(check.high||check.ready!==check.total)throw Error('unready')
console.log({nx,nz,digs,blows,timeMs,check})
