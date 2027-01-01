// Opt-in builds only. Basic actions always start with the ordinary seed.
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { apply, type Road } from '../src/rules/road.ts'
import { trial } from './patch.ts'
import { cells, update } from '../src/rules/bed.ts'
import { layers } from '../src/rules/polygon.ts'
import { pavedLength, under } from '../src/rules/paving.ts'
import { tuning as t } from '../src/tuning.ts'

export function prepare(r:Road,camera:FreeCamera){
  if(location.hash==='#patch'){
    const summary=trial(r)
    console.log('TRIAL',JSON.stringify(summary))
    camera.position.set(0,t.eye,-0.85)
    camera.rotation.x=0.75
    return
  }
  if(location.hash!=='#lumps' && location.hash!=='#joint') return
  // Reconstruct two small rises on the far side of the proposed footprint.
  for(const a of r.plants) if(a.z<5) a.cuts=0
  r.held=r.block.next++
  r.slabs.set(r.held,layers(r.seed,24)[0])
  for(const [i,p] of cells.entries()) if(p.z<3.2){
    const lump=location.hash==='#lumps' && Math.abs(Math.abs(p.x)-0.15)<0.045 && Math.abs(p.z-0.15)<0.045
    r.bed.depth[i]=t.firmDepth-(lump?0.135:0)
    r.bed.firmness[i]=lump?0:1
    update(r.bed,i)
  }
  if(location.hash==='#joint'){
    if(!apply(r,{tool:'hands',target:'pave',point:{x:-0.31,z:1.53}})) throw Error('first slab')
    r.held=r.block.next++
    r.slabs.set(r.held,layers(r.seed,25)[0])
  }
  camera.position.set(0,t.eye-t.firmDepth,location.hash==='#joint'?0.68:1.4)
}

export function observe(r:Road,camera:FreeCamera,aim:()=>any,angle:()=>number){
  Object.assign(window,{readGame(){
    const {x,z}=camera.position
    const {point,target,offer,inReach}=aim()
    let lumps=0
    const v=offer?.vertices??r.paving.at(-1)?.vertices
    if(v) under(v,i=>{if(r.bed.depth[i]<t.firmDepth-0.08) lumps++})
    const firm=r.bed.firmness.reduce((a,n)=>a+Number(n===1),0)
    return {x,z,eye:camera.position.y,point,target,offer,inReach,green:r.green,lumps,angle:angle(),
      block:r.block,b:r.boulders[0],plants:r.plants.filter(a=>a.cuts && a.z<4),
      held:r.held,loose:r.loose,count:r.paving.length,metres:pavedLength(r),firm,bite:r.biteSeed,
      last:r.paving.at(-1),sand:r.joints.runs.size}
  }})
}
