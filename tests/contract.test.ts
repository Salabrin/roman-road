import {test,expect} from 'vitest'
import {apply,start,advance,type Road} from '../src/rules/road.ts'
import {planned,preview} from '../src/rules/line.ts'
import {areaOf,overlap,box} from '../src/rules/polygon.ts'
import {sample} from '../src/rules/bed.ts'
import {tuning as t} from '../src/tuning.ts'
const plant=(r:Road,x:number,z:number)=>apply(r,{tool:'hands',target:'plant',point:{x,z}})
const pull=(r:Road,id:number)=>apply(r,{tool:'hands',target:'unplant',id})
const dig=(r:Road,x:number,z:number)=>apply(r,{tool:'spade',timeMs:r.ready.spade,point:{x,z},from:{x,z:z-1}})
function take(r:Road){
  expect(apply(r,{tool:'hands',target:'accept'})).toBe(true)
  expect(apply(r,{tool:'hands',target:'poles'})).toBe(true)
  expect(plant(r,0,0)).toBe(true)
}
test('contract and open stretch constrain the footprint of every earth tool',()=>{
  const r=start(42)
  r.plants=[]; r.buried=[]
  expect(plant(r,0,6)).toBe(false)
  dig(r,0,1)
  expect(r.bed.depth.every(n=>!n)).toBe(true)
  take(r)
  expect(plant(r,0,2.99)).toBe(false)
  expect(plant(r,0,6)).toBe(true)
  expect(plant(r,6,11)).toBe(false)
  expect(preview(r,{x:11,z:10}).reason).toBe('sharp')
  expect(plant(r,5,11)).toBe(true)
  const [a,b]=r.line.stretches
  expect(a.poly[2]).toEqual(b.poly[1])
  expect(overlap(a.poly,b.poly)).toBe(false)
  expect(areaOf(a.poly)+areaOf(b.poly)).toBeCloseTo(r.line.length*t.width)
  expect(planned(r,{x:2,z:8})).toBe(true)
  apply(r,{tool:'hands',target:'leave',point:{x:0,z:2}})
  expect(pull(r,1)).toBe(true)
  expect(planned(r,{x:0,z:4})).toBe(false)
  expect(plant(r,0,6)).toBe(true)
  for(const x of [2.35,3.9]){
    dig(r,x,2)
    apply(r,{tool:'rammer',holdMs:0,point:{x,z:2},timeMs:r.ready.rammer})
  }
  expect(r.bed.depth[sample({x:2.25,z:2})]).toBeGreaterThan(0)
  for(const x of [2.55,3.9]){
    expect(r.bed.depth[sample({x,z:2})]).toBe(0)
    expect(r.bed.firmness[sample({x,z:2})]).toBe(0)
  }
  expect(pull(r,1)).toBe(false)
  expect(r.line.coins).toBe(0)
})
test('15 cm of overhang is allowed, further offers stay in hand',()=>{
  const r=start(11)
  take(r); plant(r,0,8)
  apply(r,{tool:'hands',target:'leave',point:{x:0,z:2}})
  r.plants=[];r.buried=[]
  r.bed.depth.fill(t.firmDepth);r.bed.firmness.fill(1);r.bed.heights.fill(-t.firmDepth)
  for(const [z,x,ok] of [[2,2.30,1],[4,2.31,0]]){
    r.slabs.set(z,{vertices:box(.5,.5),height:.2})
    r.stack.push(z)
    expect(apply(r,{tool:'hands',target:'pave',point:{x,z}})).toBe(!!ok)
  }
  advance(r,100)
  expect(r.line.phase).toBe('work')
})

test('bank an open course, pay the closed fraction once and retain the high water mark',()=>{
  const r=start(7,12)
  r.buried=[];r.plants=[]
  take(r)
  plant(r,0,6)
  const leave=()=>apply(r,{tool:'hands',target:'leave',point:{x:-3,z:1}})
  leave()
  r.bed.depth.fill(t.firmDepth);r.bed.firmness.fill(1);r.bed.heights.fill(-t.firmDepth)
  const pave=(id:number)=>apply(r,{tool:'hands',target:'pave',point:{x:-2.1+id*.6,z:1}})
  for(let i=0;i<8;i++){
    r.slabs.set(i,{vertices:box(.56,.56),height:.2})
    r.stack.push(i)
    expect(pave(i)).toBe(true)
  }
  expect(r.line.paved).toBeGreaterThan(.5)
  expect(r.line.coins).toBe(0)
  apply(r,{tool:'hands',target:'bundle',id:0})
  expect(plant(r,0,12)).toBe(true)
  leave()
  const paid=r.line.coins
  expect(paid).toBe(Math.floor(t.fee*r.line.paved/12+1e-8))
  expect(apply(r,{tool:'hands',target:'paved',id:3})).toBe(true)
  expect(r.line.paved).toBe(0)
  expect(pave(3)).toBe(true)
  expect(r.line.coins).toBe(paid)
  expect(r.line.phase).toBe('work')
})

test('an open repair preserves other stretches and cannot cross a previous one',()=>{
  const r=start(42)
  take(r)
  for(const [x,z] of [[0,6],[0,12],[0,19],[0,26]])expect(plant(r,x,z)).toBe(true)
  apply(r,{tool:'hands',target:'leave',point:{x:0,z:5}})
  r.plants=[];r.buried=[]
  dig(r,0,23)
  expect(pull(r,3)).toBe(false)
  expect(pull(r,1)).toBe(true)
  expect(r.line.stretches.map(s=>s.id)).toEqual([2,3])
  expect(planned(r,{x:0,z:23})).toBe(true)
  expect(plant(r,1,6)).toBe(true)
  expect(pull(r,4)).toBe(false)
  const loop=start(42)
  take(loop)
  for(const [x,z] of [[0,6],[0,12],[3,15],[7,15],[10,12],[10,8],[7,5],[4,5]])expect(plant(loop,x,z)).toBe(true)
  expect(preview(loop,{x:-2,z:5}).reason).toBe('cross')
  expect(plant(loop,-2,5)).toBe(false)
})

test('an edge stone can be exposed without excavating the far side',()=>{
  const r=start(42)
  take(r)
  plant(r,0,6)
  r.plants=[]
  const rock={...r.buried[0],x:2.4,z:3}
  r.buried=[rock]
  for(const z of [2.7,3.3])for(const x of [2.05,2.38])for(let i=0;i<3;i++)dig(r,x,z)
  expect(r.loose.some(s=>s.id===rock.id)).toBe(true)
  expect(r.bed.depth[sample({x:2.48,z:3})]).toBe(0)
})
