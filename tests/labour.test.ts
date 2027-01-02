import {expect,test} from 'vitest'
import {start} from './straight.ts'
import {apply,advance} from '../src/rules/road.ts'
import {tuning as t} from '../src/tuning.ts'
import {area,sample,rockFace} from '../src/rules/bed.ts'
import {areaOf,layers} from '../src/rules/polygon.ts'
import {footprint} from '../src/rules/paving.ts'

test('same tilted stone, same socket, zero release speed and no launch on the next step',()=>{
  const r=start(42),s=r.buried[0]
  r.plants=[]
  const top=s.y+s.height/(2*Math.cos(s.tilt))
  expect(rockFace(s,s)?.top).toBeCloseTo(top,10)
  for(const dx of [0,-.4,.4])for(const dz of [0,-.4,.4]){
    if(r.loose.length)break
    const point={x:s.x+dx,z:s.z+dz}
    apply(r,{tool:'spade',point,from:{x:point.x,z:point.z-1},timeMs:r.ready.spade})
    if(!r.loose.length)advance(r,t.strokeMs)
  }
  const a=r.loose[0]
  expect(a.y).toBe(s.y)
  expect([a.x,a.z,a.height,a.rotation.z]).toEqual([s.x,s.z,s.height,Math.sin(s.tilt/2)])
  expect(a.vertices).toEqual(s.vertices)
  expect(a.speed).toBe(0)
  const has=footprint(a)
  for(let x=-.4;x<.4;x+=.02)for(let z=-.4;z<.4;z+=.02){
    const p={x:a.x+x,z:a.z+z}
    expect(has(p)).toBe(!!rockFace(s,p))
  }
  for(let i=0;i<100;i++){
    advance(r,t.stepMs)
    expect(a.y).toBeLessThan(s.y+.002)
  }
  expect(apply(r,{tool:'hands',target:'loose',id:a.id})).toBe(true)
  const held=r.raw.get(r.held!)!
  expect(held.layers).toEqual(layers(42,s.id))
  expect([held.vertices,held.height]).toEqual([s.vertices,s.height])
  expect(apply(r,{tool:'hands',target:'drop',point:{x:3,z:1}})).toBe(true)
  const down=r.loose.find(stone=>stone.id===a.id)!
  expect([down.vertices,down.height]).toEqual([s.vertices,s.height])
})

test('six blows release a long block, two blows per seam, no ejection speed',()=>{
  const r=start(42),b=r.boulders[0]
  expect(t.chipsPerStone).toBe(6)
  for(let i=1;i<=6;i++){
    expect(apply(r,{tool:'pick',first:0,timeMs:r.ready.pick})).toBe(true)
    expect(r.loose.length).toBe(Number(i===6))
  }
  const a=r.loose[0]
  expect(apply(r,{tool:'hands',target:'loose',id:a.id})).toBe(true)
  expect(apply(r,{tool:'hands',target:'load'})).toBe(true)
  for(let i=0;r.block.load!==null;i++){
    expect(i).toBeLessThan(12)
    expect(!!r.block.crack).toBe(i%2===1)
    expect(apply(r,{tool:'hammer',timeMs:r.ready.hammer,facing:{x:1,z:0}})).toBe(true)
    expect(r.loose.length).toBe(Math.floor((i+1)/2)+Number(r.block.load===null))
    expect(!!r.block.crack).toBe(i%2===0)
    if(i%2)expect(r.loose[(i-1)/2].speed).toBe(0)
    advance(r,t.hammerMs)
    // The first slab has tipped past the lip after one beat. By the
    // next beat it is below the bench, then it settles flat.
    if(i===1)expect(r.loose[0].x).toBeGreaterThan(r.block.x+t.railLength/2)
    if(i===2)expect(r.loose[0].y).toBeLessThan(t.blockHeight)
    if(i===3)expect(r.loose[0].y).toBeCloseTo(t.bedRise/2,3)
  }
  expect(r.loose.length).toBe(r.raw.get(b.nextStone-1)!.layers.length)
  const counts=new Set<number>()
  for(const rock of r.boulders)for(let i=0;i<rock.capacity;i++){
    const block=r.raw.get(rock.source+i)!
    counts.add(block.layers.length)
    expect(block.height).toBeCloseTo(block.layers.reduce((n,p)=>n+p.height,0),10)
    expect(areaOf(block.vertices)*block.height).toBeCloseTo(block.layers.reduce((n,p)=>n+p.height*areaOf(p.vertices),0),10)
  }
  expect([...counts].sort()).toEqual([4,5,6])
})
test('larger blade conserves the load to five metres, one ordinary centre presses the floor flat',()=>{
  expect([t.digWidth,t.digLength,t.ramWidth,t.zoneWidth]).toEqual([.75,1.2,1.6,.3])
  const r=start(42),p={x:0,z:34.5}
  r.plants=[];r.buried=[]
  apply(r,{tool:'spade',point:p,from:{x:1,z:p.z},timeMs:0})
  const removed=r.bed.depth.reduce((n,v,i)=>n+v*area(i),0)
  expect(removed).toBeGreaterThan(.075)
  expect(r.soil.flights.reduce((n,f)=>n+f.volume,0)).toBeCloseTo(removed,9)
  expect(r.soil.flights.every(f=>Math.abs(f.x+5)<.03)).toBe(true)
  advance(r,1600)
  expect(r.soil.landed).toBeCloseTo(removed,9)
  apply(r,{tool:'spade',point:p,from:{x:1,z:p.z},timeMs:1600})
  apply(r,{tool:'rammer',point:p,timeMs:2000,holdMs:0})
  expect(r.bed.firmness[sample(p)]).toBe(1)
  expect(r.bed.firmness[sample({...p,x:.75})]).toBeGreaterThan(0)
  expect(r.bed.firmness[sample({...p,x:.9})]).toBe(0)
})
