import {expect,test} from 'vitest'
import {advance,apply,start} from '../src/rules/road.ts'
import {bulk,carriedBulk,cut,selection,stems} from '../src/rules/clearing.ts'
import {loadFactor} from '../src/rules/paving.ts'
import {tuning as t} from '../src/tuning.ts'

test('hold cadence, fitting pieces in distance order, separate throws and stacked landings replay',()=>{
  function run(){
    const r=start(42),a=r.plants[0]
    cut(r,a,{...a,y:.13},{x:a.x-2,z:a.z})
    const original=r.brush.map(b=>b.wood)
    const point={x:a.x+.3,z:a.z}
    const take=()=>apply(r,{tool:'hands',target:'gather',point})
    const order=selection(r,point)
    expect(order.pieces).toHaveLength(8)
    const distances=order.pieces.map(b=>Math.hypot(b.x-point.x,b.z-point.z))
    expect(distances).toEqual([...distances].sort((a,b)=>a-b))
    for(const b of order.pieces){
      expect(take()).toBe(true)
      expect(r.armful.at(-1)).toBe(b)
      advance(r,199)
      expect(take()).toBe(false)
      advance(r,1)
    }
    expect(loadFactor(r)).toBe(.85)
    expect(take()).toBe(false)
    expect(r.brush).toContain(order.refused)
    const toss=()=>expect(apply(r,{tool:'hands',target:'discard',from:point,point:{x:5,z:point.z}})).toBe(true)
    toss()
    while(take())advance(r,t.gatherMs)
    expect(carriedBulk(r)).toBe(4)
    toss()
    expect(r.brush.map(b=>b.wood)).toEqual(expect.arrayContaining(original))
    expect(r.brush.every(b=>Math.hypot(b.x-point.x,b.z-point.z)<=t.brushCast+1e-8)).toBe(true)
    expect(new Set(r.brush.map(b=>b.x)).size).toBeGreaterThan(6)
    expect(Math.max(...r.brush.map(b=>b.lift!))).toBeGreaterThan(t.brushLayer)
    return r.brush
  }
  expect(run()).toEqual(run())
})

test('a bare trunk counts as a branch, two fit and a third stays',()=>{
  const r=start(42),a=r.plants[52]
  while(a.cuts)cut(r,a,stems(a)[0],{x:a.x,z:a.z-2})
  const end=r.brush.at(-1)!
  expect(end.fall).toBeUndefined()
  expect(end.wood![0].radius).toBe(.12)
  expect(r.brush.every(b=>bulk(b)===4)).toBe(true)
  for(const accepted of [true,true,false]){
    expect(apply(r,{tool:'hands',target:'gather',point:end})).toBe(accepted)
    advance(r,200)
  }
  expect(r.armful[0]).toBe(end)
  expect(carriedBulk(r)).toBe(8)
})

function drag(){
  const r=start(42),a=r.plants[1]
  for(let i=0;i<2;i++)cut(r,a,{...a,y:.1},{x:a.x,z:a.z-2})
  r.plants=[]
  const b=r.brush[0]
  b.x=0;b.z=5
  expect(apply(r,{tool:'hands',target:'gather',point:b})).toBe(false)
  expect(apply(r,{tool:'hands',target:'drag',id:b.id,from:{x:0,z:4}})).toBe(true)
  expect(loadFactor(r)).toBe(.6)
  const haul=(x:number,z:number)=>expect(apply(r,{tool:'hands',target:'haul',delta:{x,z}})).toBe(true)
  return {r,b,haul}
}

test('the crown follows a turn, stays at release, escapes initial contact and replays',()=>{
  function run(){
    const {r,b,haul}=drag()
    r.plants.push({x:0,z:6.37,stump:true,cuts:0,size:1.15})
    haul(0,-2)
    expect(b.z).toBeCloseTo(2+t.gripLength)
    haul(-2,0)
    expect(b.angle).toBeGreaterThan(.2)
    const end=structuredClone(b)
    expect(apply(r,{tool:'hands',target:'release'})).toBe(true)
    expect(loadFactor(r)).toBe(1)
    expect(apply(r,{tool:'hands',target:'haul',delta:{x:1,z:0}})).toBe(false)
    expect(b).toEqual(end)
    return end
  }
  expect(run()).toEqual(run())
})

test.each(['plant','stone','cradle','house','outcrop'])('snag on %s stops a long step',kind=>{
  const {r,b,haul}=drag()
  const p={x:0,z:2.4}
  if(kind==='plant')r.plants.push({...t.plants[1],...p})
  if(kind==='stone')r.physics.shed(r.boulders[0],r.boulders[0].nextStone)
  if(kind==='stone')Object.assign(r.loose[0],p)
  if(kind==='cradle')Object.assign(r.block,p)
  if(kind==='house')r.line.houses.push({...p,h:3,dir:1,poly:[{x:-2,z:1},{x:2,z:1},{x:2,z:3},{x:-2,z:3}]})
  if(kind==='outcrop')Object.assign(r.boulders[0],p)
  haul(0,-3.5)
  expect(b.z).toBeGreaterThan(2.4)
  const at=r.dragging!.feet.z
  haul(0,-1)
  // The feet can still slide tangentially against the obstacle.
  expect(at-r.dragging!.feet.z).toBeLessThan(.001)
})

test('a trailing branch catches a stump outside the player path, then slack lets the player back out',()=>{
  const {r,b,haul}=drag()
  r.plants.push({x:.68,z:4.7,stump:true,cuts:0,size:1.15})
  haul(0,-3)
  expect(b.z).toBeGreaterThan(2)
  const at=r.dragging!.feet.z
  haul(0,-.4)
  expect(r.dragging!.feet.z).toBeCloseTo(at)
  haul(0,.3)
  expect(r.dragging!.feet.z).toBeGreaterThan(at+.29)
})

test('walking straight over the grip turns a leading crown back behind the player',()=>{
  const {b,haul}=drag()
  haul(0,3)
  haul(0,3)
  expect(Math.cos(b.angle)).toBeLessThan(-.8)
})
