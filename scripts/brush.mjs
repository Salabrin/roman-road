// Repeatable tool-time comparison. Use the same seed, plants, view
// directions and cutting heights on both builds. No camera travel time.
import assert from 'node:assert/strict'
import {start,apply,advance} from '../src/rules/road.ts'
import {stems} from '../src/rules/limbs.ts'
import {tuning as t} from '../src/tuning.ts'

const r=start(42),plants=r.plants
function fell(index,style,dx,dz){
  const a=structuredClone(plants[index])
  r.plants=[a]
  r.brush=[]
  const from={x:a.x+dx,z:a.z+dz}
  let blows=0
  while(a.cuts){
    assert.ok(blows<20)
    // Work down from the leafy top to the shoulder, then the forks.
    const heights=style==='top'?[1.15,.89,.68]:[]
    const y=style==='base'?.13:heights[blows]
    const point=y===undefined?stems(a)[0]:{x:a.x,z:a.z,y}
    assert.ok(apply(r,{tool:'billhook',point,from,aimed:0,timeMs:r.ready.billhook}))
    blows++
  }
  return blows
}
for(const id of [1,52,70]){
  for(const [side,x,z] of [['S',0,-2],['E',2,0],['N',0,2],['W',-2,0]]){
    console.log(id,side,...['base','middle','top'].map(style=>fell(id,style,x,z)))
  }
}
for(const [id,style] of [[0,'base'],[1,'base'],[52,'middle']]){
  fell(id,style,0,-2)
  const {x,z}=r.plants[0],from={x,z:z+1},point={x,z:z+5}
  const original=r.brush.length
  let ms=0,takes=0,throws=0
  const tree=r.brush.find(b=>b.fall!==undefined)
  if(tree){
    const old={x:tree.x,z:tree.z},angle=1.18,dx=Math.sin(angle),dz=Math.cos(angle)
    assert.ok(apply(r,{tool:"hands",target:"drag",id:tree.id,from:{x:tree.x+dx,z:tree.z+dz}}))
    const dt=20,step=t.speed*t.dragSpeed*dt/1000
    while(Math.hypot(tree.x-old.x,tree.z-old.z)<3){
      assert.ok(ms<4000,JSON.stringify([tree.x,tree.z,tree.angle,r.dragging]))
      assert.ok(apply(r,{tool:"hands",target:"haul",delta:{x:dx*step,z:dz*step}}))
      advance(r,dt);ms+=dt
    }
    assert.ok(apply(r,{tool:"hands",target:"release"}))
    console.log(id,style,{original,ms,drags:1})
    continue
  }
  while(r.brush.some(p=>p.z<z+2)){
    const p=r.brush.find(p=>p.z<z+2)
    const wait=n=>{ms+=n;advance(r,n)}
    const before=takes
    while(apply(r,{tool:'hands',target:'gather',point:p})){
      takes++
      wait(t.gatherMs??t.pickupMs)
    }
    assert.ok(takes>before)
    assert.ok(apply(r,{tool:'hands',target:'discard',from,point}))
    throws++
    wait(t.pickupMs)
  }
  console.log(id,style,{original,ms,takes,throws})
}
