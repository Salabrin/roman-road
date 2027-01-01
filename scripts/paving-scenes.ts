// Read-only probes for the optional Chrome control test.
import type {FreeCamera} from '@babylonjs/core/Cameras/freeCamera'
import type {Road} from '../src/rules/road.ts'
import {under,pavedLength} from '../src/rules/paving.ts'
import {stems,canPull,freeRoots} from '../src/rules/clearing.ts'
import {tuning as t} from '../src/tuning.ts'

export function observe(r:Road,camera:FreeCamera,aim:()=>any,angle:()=>number){
  Object.assign(window,{readGame(){
    const {x,z}=camera.position
    const {point,target,offer,inReach,proposal}=aim()
    const pole=camera.getScene().meshes.find(m=>m.metadata?.kind==='pole' && m.metadata.index===-1 && m.isEnabled())
    const mark=pole && {lift:pole.position.y,tilt:Math.hypot(pole.rotation.x,pole.rotation.z),flag:pole.getChildMeshes()[0].rotation.y}
    let lumps=0
    const v=offer?.vertices??r.paving.at(-1)?.vertices
    if(v) under(v,i=>{if(r.bed.depth[i]<t.firmDepth-0.08) lumps++})
    const firm=r.bed.firmness.reduce((a,n)=>a+Number(n===1),0)
    const find=camera.getScene().meshes.find(m=>['loose','exposed'].includes(m.metadata?.kind)&&m.metadata.index===0)
    const stone=find&&{mesh:find.uniqueId,kind:find.metadata.kind,y:find.position.y,vertices:find.getTotalVertices()}
    return {mark,anchor:proposal?.a,spans:r.line.stretches.map(s=>s.id),missing:r.line.missing,stone,flights:r.soil.flights,landed:r.soil.landed,buried:r.buried.map(a=>({id:a.id,exposure:a.exposure})),accepted:r.line.accepted,closed:r.line.closed,nodes:r.line.nodes,poles:r.line.poles,piles:r.line.bundles,
      obstacles:r.plants,boulders:r.boulders,phase:r.line.phase,coins:r.line.coins,impact:r.impact,brush:r.brush,arm:r.armful.length,stems:r.plants.map(stems),
      stumps:r.plants.filter(a=>a.stump).map(a=>({...a,free:freeRoots(r,a),pull:canPull(r,a)})),
      x,z,eye:camera.position.y,point,target,offer,inReach,green:r.green,lumps,angle:angle(),
      block:r.block,b:r.boulders[0],plants:r.plants.filter(a=>a.cuts && a.z<4 && Math.abs(a.x)<2.4),
      stack:r.stack,held:r.held,loose:r.loose,count:r.paving.length,metres:pavedLength(r),firm,bite:r.biteSeed,
      last:r.paving.at(-1),sand:r.joints.runs.size}
  }})
}
