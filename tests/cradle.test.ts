import {test,expect} from 'vitest'
import {apply,advance,start,type Order,type Road} from '../src/rules/road.ts'
import {blockAt,offerLoad,stock} from '../src/rules/masonry.ts'
import {railEdge} from '../src/rules/cradle.ts'
import {areaOf,box,cut,layers} from '../src/rules/polygon.ts'
import {tuning as t} from '../src/tuning.ts'

const facing={x:0,z:1}
function yes(r:Road,o:Order){expect(apply(r,o),JSON.stringify(o)).toBe(true)}
function hammer(r:Road){
  yes(r,{tool:'hammer',timeMs:r.ready.hammer,facing:{x:1,z:0}})
}

test('sleepers raise the rails and extend the outline only below their ends',()=>{
  const r=start(42),b=r.block
  expect(t.blockHeight).toBeCloseTo(.4)
  expect(blockAt(r,{x:b.x+t.sleeperOffset,z:b.z-.35})).toBe(true)
  expect(blockAt(r,{x:b.x+t.sleeperOffset,z:b.z-.37})).toBe(false)
  r.physics.putDown(23,{x:b.x,z:b.z},0)
  advance(r,2000)
  expect(r.loose[0].y).toBeCloseTo(t.blockHeight+r.raw.get(23)!.height/2,2)
})

test('fixed back face, free last slab and individual pickup, from quarry and soil',()=>{
  function run(id:number){
    const r=start(42),b=r.block,parts=r.raw.get(id)!.layers
    r.physics.putDown(id,{x:4,z:2},0)
    yes(r,{tool:'hands',target:'loose',id})
    yes(r,{tool:'hands',target:'load'})
    const initial=stock(r)
    function pose(){
      const {x,y,z,yaw,tilt}=stock(r)
      return [x,y,z,yaw,tilt]
    }
    const startPose=pose()
    expect(initial.front).toBeCloseTo(b.x+t.railLength/2)
    for(let i=1;i<parts.length;i++){
      expect(pose()).toEqual(startPose)
      expect(stock(r).seam.x).toBeCloseTo(initial.front-i*t.bedRise,10)
      expect(b.crack).toBeNull()
      hammer(r)
      expect(b.crack).toBeTruthy()
      advance(r,t.hammerMs)
      expect(r.loose.length).toBe(i-1)
      expect(pose()).toEqual(startPose)
      hammer(r)
      expect(r.loose[i-1].speed).toBe(0)
      expect(b.crack).toBeNull()
      advance(r,t.hammerMs)
    }
    expect(b.load).toBeNull()
    expect(apply(r,{tool:'hammer',timeMs:r.ready.hammer,facing})).toBe(false)
    expect(r.loose).toHaveLength(parts.length)
    advance(r,4000)
    const settled=structuredClone(r.loose)
    const last=settled.at(-1)!
    expect(last.x).toBeCloseTo(initial.x+t.bedRise/2,10)
    expect(last.rotation.z).toBeCloseTo(Math.sin(initial.tilt/2),10)
    expect(settled[0].x).toBeGreaterThan(initial.front)
    expect(settled[0].y).toBeCloseTo(t.bedRise/2,3)
    for(const [i,s] of settled.entries()){
      expect(s.sleeping).toBe(true)
      // Distance of the centre to the nearest point on the cradle's
      // outer rectangle. No centre may settle in the space below it.
      const dx=Math.abs(s.x-b.x),dz=Math.abs(s.z-b.z-railEdge+t.sleeperLength/2)
      expect(Math.hypot(Math.max(0,dx-t.railLength/2),Math.max(0,dz-t.sleeperLength/2))).toBeLessThan(1)
      if(dx<t.railLength/2 && dz<t.sleeperLength/2)expect(s.y).toBeGreaterThan(t.blockHeight-.001)
      if(i)expect(s.x).toBeLessThan(settled[i-1].x-.08)
      expect(r.slabs.get(s.id)).toEqual(parts[i])
    }
    for(const [i,s] of settled.entries()){
      yes(r,{tool:'hands',target:'loose',id:s.id})
      yes(r,{tool:'hands',target:'drop',point:{x:-5,z:i}})
      advance(r,500)
    }
    return [settled,r.loose,b]
  }
  expect(run(23)).toEqual(run(23))
  run(25)
  run(0)
})

test('timber outline leaves the channel open and only intersecting material refuses a load',()=>{
  const r=start(42),b=r.block
  expect(blockAt(r,b)).toBe(false)
  expect(blockAt(r,{x:b.x-.51,z:b.z})).toBe(true)
  expect(blockAt(r,{x:b.x+.71,z:b.z+.16})).toBe(true)
  expect(blockAt(r,{x:b.x,z:b.z+.26})).toBe(false)
  r.stack.push(23)
  r.slabs.set(888,layers(42,0)[0])
  r.physics.putDown(888,{x:b.x+.3,z:b.z},t.blockHeight)
  r.physics.putDown(1,{x:b.x+2,z:b.z},0)
  expect(offerLoad(r)!.blockers).toEqual([888])
  expect(apply(r,{tool:'hands',target:'load'})).toBe(false)
  expect(r.held).toBe(23)
  r.physics.take(888)
  yes(r,{tool:'hands',target:'load'})
})

test('cut direction is fixed at loading, halves keep volume, retained chip has real support',()=>{
  for(const vertices of [layers(42,23)[0].vertices,box(.15,.29)]){
    const r=start(42),b=r.block
    r.slabs.set(500,{vertices,height:t.bedRise})
    r.stack.push(500)
    yes(r,{tool:'hands',target:'load',facing:vertices.length===4?{x:1,z:0}:facing})
    const s=stock(r)
    expect(cut(vertices,b.axis)).toBeDefined()
    hammer(r)
    expect(stock(r)).toEqual(s)
    expect(b.crack).toEqual(b.axis)
    hammer(r)
    expect(r.loose.map(a=>a.speed)).toEqual([0,0])
    advance(r,2000)
    const [kept,off]=[...r.loose].sort((a,b)=>a.z-b.z)
    expect(r.loose.every(a=>a.sleeping)).toBe(true)
    expect(kept.y).toBeCloseTo(t.blockHeight+t.bedRise/2,3)
    expect(off.y).toBeCloseTo(t.bedRise/2,3)
    expect(off.z).toBeGreaterThan(s.seam.z)
    expect(areaOf(kept.vertices!)+areaOf(off.vertices!)).toBeCloseTo(areaOf(vertices),10)
    yes(r,{tool:'hands',target:'block'})
    advance(r,2000)
    expect(kept.y).toBeCloseTo(t.bedRise/2,3)
  }
})
