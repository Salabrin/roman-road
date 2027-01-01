import {apply,type Road} from '../src/rules/road.ts'
import {patch} from '../src/rules/bed.ts'
import {tuning as t} from '../src/tuning.ts'

// A fixed test bed with fifty nearly square, clipped-corner slabs.
// The contract is closed but the road stays unfinished.
export function fifty(r:Road){
  for(const target of ['accept','poles'] as const)apply(r,{tool:'hands',target})
  for(const z of [0,10,20,30,t.gateDistance])apply(r,{tool:'hands',target:'plant',point:{x:0,z}})
  apply(r,{tool:'hands',target:'leave',point:{x:-4,z:0}})
  r.plants=r.plants.filter(a=>a.z>7)
  r.buried=r.buried.filter(a=>a.z>7)
  patch({x:0,z:3},3,3,(i)=>{
    r.bed.depth[i]=t.firmDepth
    r.bed.heights[i]=-t.firmDepth
    r.bed.firmness[i]=1
  })
  const pitch=t.width/7,h=(pitch-t.joint)/2
  for(let k=0;k<50;k++){
    const id=2000+k,x=(k%7-3)*pitch,z=(Math.floor(k/7)+.5)*pitch
    const d=h-.04-.014*(k%5)
    const vertices=[[-d,-h],[d,-h],[h,-d],[h,d],[d,h],[-d,h],[-h,d],[-h,-d]].map(([x,z])=>({x,z}))
    r.slabs.set(id,{vertices,height:t.bedRise})
    r.stack.push(id)
    if(!apply(r,{tool:'hands',target:'pave',point:{x,z}}))throw Error('placement '+k)
  }
}
