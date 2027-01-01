// Opt-in builds only. Basic actions always start with the ordinary seed.
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { advance, apply, type Road } from '../src/rules/road.ts'
import { canPull, stems, freeRoots } from '../src/rules/clearing.ts'
import { box,at } from '../src/rules/polygon.ts'
import { rebuild } from '../src/rules/joints.ts'
import { trial } from './patch.ts'
import { cells, update } from '../src/rules/bed.ts'
import { layers } from '../src/rules/polygon.ts'
import { pavedLength, under } from '../src/rules/paving.ts'
import { tuning as t } from '../src/tuning.ts'

export function prepare(r:Road,camera:FreeCamera){
  if(location.hash==='#materials'){
    r.plants.length=r.buried.length=0
    for(const [i,p] of cells.entries()) if(p.z>=3 && p.z<7 || p.z>=9 && p.z<11 || p.z>14 && p.x>0){
      r.bed.depth[i]=t.firmDepth
      r.bed.firmness[i]=Number(p.z>=5 && p.z<14)
      update(r.bed,i)
    }
    for(let k=0;k<4;k++){
      const x=(k-1.5)*1.14
      r.physics.putDown(800+k,{x,z:8},0)
      r.plants.push({...t.plants[1],x,z:12})
      const p={x,z:10},id=900+k,vertices=box(0.68,0.72)
      r.slabs.set(id,{vertices,height:t.bedRise})
      r.paving.push({...p,id,vertices:at(vertices,p,0),angle:0})
      rebuild(r,p)
    }
    advance(r,1300)
    return
  }
  if(location.hash==='#garden'){
    r.plants=t.plants.map((a,i)=>({...a,x:(i-1)*1.5,z:1}))
    return
  }
  if(location.hash==='#yard'){
    // Two sibling sets arranged in a row for the carry test. The basic
    // route exercises actual mining, loading, splitting and recutting.
    for(const [i,slab] of [...layers(r.seed,23),...layers(r.seed,24)].slice(0,5).entries()){
      const id=r.block.next++
      r.slabs.set(id,slab)
      r.physics.putDown(id,{x:(i-1)*0.85,z:i<3?-1.57:-4.4},0)
    }
    advance(r,1500)
    return
  }
  if(location.hash==='#patch'){
    const summary=trial(r)
    console.log('TRIAL',JSON.stringify(summary))
    camera.position.set(0,t.eye,-0.85)
    camera.rotation.x=0.75
    return
  }
  if(!['#lumps','#joint'].includes(location.hash)) return
  // Reconstruct two small rises on the far side of the proposed footprint.
  for(const a of r.plants) if(a.z<5) a.cuts=0
  r.stack.push(r.block.next++)
  r.slabs.set(r.held!,layers(r.seed,24)[0])
  for(const [i,p] of cells.entries()) if(p.z<3.2){
    const lump=location.hash==='#lumps' && Math.abs(Math.abs(p.x)-0.15)<0.045 && Math.abs(p.z-0.15)<0.045
    r.bed.depth[i]=t.firmDepth-(lump?0.135:0)
    r.bed.firmness[i]=lump?0:1
    update(r.bed,i)
  }
  if(location.hash==='#joint'){
    if(!apply(r,{tool:'hands',target:'pave',point:{x:-0.31,z:1.53}})) throw Error('first slab')
    r.stack.push(r.block.next++)
    r.slabs.set(r.held!,layers(r.seed,25)[0])
  }
  camera.position.set(0,t.eye-t.firmDepth,location.hash==='#lumps'?1.4:0.46)
}

export function observe(r:Road,camera:FreeCamera,aim:()=>any,angle:()=>number){
  Object.assign(window,{readGame(){
    const {x,z}=camera.position
    const {point,target,offer,inReach}=aim()
    let lumps=0
    const v=offer?.vertices??r.paving.at(-1)?.vertices
    if(v) under(v,i=>{if(r.bed.depth[i]<t.firmDepth-0.08) lumps++})
    const firm=r.bed.firmness.reduce((a,n)=>a+Number(n===1),0)
    return {impact:r.impact,brush:r.brush,arm:r.armful.length,stems:r.plants.map(stems),
      stumps:r.plants.filter(a=>a.stump).map(a=>({...a,free:freeRoots(r,a),pull:canPull(r,a)})),
      packing:r.joints.grid.includes(3),x,z,eye:camera.position.y,point,target,offer,inReach,green:r.green,lumps,angle:angle(),
      block:r.block,b:r.boulders[0],plants:r.plants.filter(a=>a.cuts && (a.z<4 || location.hash==='#materials')),
      stack:r.stack,held:r.held,loose:r.loose,count:r.paving.length,metres:pavedLength(r),firm,bite:r.biteSeed,
      last:r.paving.at(-1),sand:r.joints.runs.size}
  }})
}
