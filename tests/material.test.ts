import {start} from './straight.ts'
import { test, expect } from 'vitest'
import { apply, advance, type Order } from '../src/rules/road.ts'
import { freeRoots, stems, canPull } from '../src/rules/clearing.ts'
import { update, patch, sample } from '../src/rules/bed.ts'
import { soilIndex } from '../src/rules/soil.ts'
import { fit } from '../src/rules/paving.ts'
import { box } from '../src/rules/polygon.ts'
import { repeat } from '../src/rules/charge.ts'
import { tuning as t } from '../src/tuning.ts'

const p={x:0,z:2.1}, from={x:0,z:0}, i=sample(p)
function fixture(){
  const r=start(42)
  r.plants.length=r.buried.length=0
  const yes=(o:Order)=>expect(apply(r,o),JSON.stringify(o)).toBe(true)
  const hit=(tool:'billhook'|'rammer'|'spade'|'pick',q=p)=>{
    const timeMs=r.ready[tool]
    yes({tool,timeMs,point:{...q,y:0},first:-1,from,holdMs:(r.green+0.1)*t.meterMs} as Order)
  }
  return {r,hit,yes,b:r.bed}
}
test('one print across the lip packs brown earth, firms the floor and leaves a new impression on firm earth',()=>{
  const {r,b,hit}=fixture()
  patch(p,1,1,(k,q)=>{if(q.x>=0){b.depth[k]=t.firmDepth;update(b,k)}})
  hit('rammer')
  expect(b.heights[i-1]).toBe(-t.dent)
  expect(b.firmness[i]).toBe(1)
  expect(r.impact.map(m=>m.material)).toContain('earth')
  expect(r.impact.map(m=>m.material)).toContain('loose')
  r.stack.push(909)
  r.slabs.set(909,{vertices:box(0.32,0.32),height:0.2})
  expect(fit(r,p).reason).toBe('shallow')
  hit('rammer',{...p,x:t.ramWidth/2-.01})
  expect(b.impression[i]).toBeCloseTo(0.01)
  hit('spade')
  expect(b.packed[i-1]).toBe(0)
  expect(b.depth[i-1]).toBeCloseTo(t.bite)
  expect(b.firmness[i]).toBeGreaterThan(0)
  hit('spade')
  expect(b.firmness[i]).toBe(0)
})
test('scraping an exhausted floor cannot mint soil, even after reworking',()=>{
  const {r,b,hit}=fixture()
  b.depth.fill(t.firmDepth)
  for(let n=0;n<16;n++)hit('spade')
  const total=()=>r.soil.flights.reduce((s,f)=>s+f.volume,0)
  expect(total()).toBeGreaterThan(0)
  const once=total()
  for(let n=0;n<6;n++){hit('rammer');hit('pick');hit('spade')}
  expect(total()).toBeCloseTo(once,5)
  expect(b.depth[i]).toBe(t.firmDepth)
})
test('pick breaks earth for a deeper bite, churns loose dirt and pries firm ground',()=>{
  const {r,b,hit}=fixture()
  hit('pick')
  expect(b.clods[i]).toBe(1)
  hit('spade')
  expect(b.depth[i]).toBeGreaterThan(t.bite)
  hit('pick')
  expect(b.clods[i]).toBe(1)
  hit('rammer')
  hit('pick')
  expect(b.firmness[i]).toBe(0)
  const j=soilIndex(p)
  r.soil.depth[j]=0.16
  hit('rammer')
  expect(r.soil.depth[j]).toBeLessThan(0.16)
  hit('pick')
  expect(r.soil.packed[j]).toBe(0)
  expect(r.soil.churn[j]).toBe(1)
  hit('spade')
  expect(r.soil.depth[j]).toBe(0)
})
test('loose stones respond physically without yielding more stone',()=>{
  for(const tool of ['pick','rammer'] as const){
    const {r,hit}=fixture()
    r.physics.putDown(600,p,0)
    advance(r,1800)
    const before=structuredClone(r.loose[0])
    hit(tool)
    advance(r,110)
    expect(r.loose).toHaveLength(1)
    expect(r.loose[0]).not.toEqual(before)
  }
})
test('rigid paving skids, scratches, pries, beds and lifts',()=>{
  const {r,b,hit,yes}=fixture()
  b.depth.fill(t.firmDepth);b.firmness.fill(1);b.heights.fill(-t.firmDepth)
  r.stack.push(900)
  r.slabs.set(900,{vertices:box(0.5,0.5),height:t.bedRise})
  yes({tool:'hands',target:'pave',point:p})
  const s=r.paving[0], v=structuredClone(s.vertices)
  expect(s.rise).toBe(t.slabSeat)
  hit("rammer")
  expect(s.rise).toBe(0)
  for(const tool of ['spade','billhook','pick'] as const){
    hit(tool)
    expect(r.impact[0].material).toBe('slab')
    expect(s.vertices).toEqual(v)
  }
  expect(s.rise).toBeGreaterThan(0)
  hit('rammer')
  expect(s.rise).toBe(0)
  hit('pick')
  yes({tool:'hands',target:'paved',id:900})
})
test('only reached stems fall, flattened brush masks the bite and gathering clears it',()=>{
  const {r,b,hit,yes}=fixture()
  const a={...t.plants[1],...p}
  r.plants.push(a)
  expect(apply(r,{tool:'hands',target:'gather',point:p})).toBe(false)
  const targets=stems(a)
  hit('rammer')
  expect(r.plants[0].flat).toBe(true)
  hit('billhook',targets[0])
  expect(stems(a).length).toBeLessThan(targets.length)
  expect(stems(a).length+r.brush.length).toBe(targets.length)
  for(const q of targets.slice(1)) hit('billhook',q)
  const piece=r.brush[0],q={...piece},k=sample(q)
  hit('rammer',q)
  expect(piece.flat).toBe(true)
  hit('spade',q)
  expect(b.depth[k]).toBe(0)
  expect(piece.z).not.toBe(q.z)
  const z=piece.z
  hit('pick',piece)
  expect(piece.z).not.toBe(z)
  yes({tool:'hands',target:'gather',point:{x:0,z:2.65}})
  expect(r.armful).toHaveLength(1)
  advance(r,t.gatherMs)
  yes({tool:'hands',target:'gather',point:{x:0,z:2.65}})
  expect(r.armful.length).toBeGreaterThan(1)
  yes({tool:'hands',target:'discard',from:p,point:{x:4,z:p.z}})
  expect(r.brush.some(s=>s.x>2.4)).toBe(true)
})
test('trunk, roots, material contacts and brush replay exactly',()=>{
  function run(){
    const {r,yes,hit,b}=fixture()
    r.plants.push({...p,...t.plants[2]})
    const a=r.plants[0],pull={tool:'hands',target:'pull',id:0} as const
    for(let n=0;a.cuts;n++){expect(n).toBeLessThan(16);hit('billhook',stems(a)[0])}
    expect(a.stump).toBe(true)
    expect(apply(r,pull)).toBe(false)
    const tree=r.brush[0]
    yes({tool:'hands',target:'drag',id:tree.id,from:{x:1,z:tree.z}})
    yes({tool:'hands',target:'haul',delta:{x:3,z:0}})
    yes({tool:'hands',target:'release'})
    expect(tree.x).toBeGreaterThan(2.4)
    hit('pick')
    expect(a.pried).toBe(true)
    expect(apply(r,pull)).toBe(false)
    for(const x of [-0.26,0.26]) for(let n=0;n<2;n++)hit('spade',{x,z:p.z})
    expect(freeRoots(r,a)).toBeGreaterThan(0.5)
    expect(canPull(r,a)).toBe(true)
    yes(pull)
    expect(a.stump).toBe(false)
    advance(r,1000)
    return [b.heights,r.brush,r.armful,r.impact,r.soil.depth]
  }
  expect(run()).toEqual(run())
})
test('each tool repeats on hold, each material accepts each in-range tool',()=>{
  for(const tool of ['pick','spade','rammer','billhook'] as const){
    expect(repeat(true,false,tool,false)).toBeTruthy()
    expect(repeat(false,false,tool,false)).toBeUndefined()
    const {r,b,hit}=fixture()
    hit(tool);expect(r.impact[0].material).toBe('earth')
    b.depth.fill(t.firmDepth);b.firmness.fill(0)
    hit(tool);expect(r.impact[0].material).toBe('loose')
    b.firmness.fill(1)
    hit(tool);expect(r.impact[0].material).toBe('firm')
    r.physics.putDown(890,p,0)
    hit(tool);expect(r.impact[0].material).toBe('rock')
    r.physics.take(890)
    r.plants.push({...p,...t.plants[0]})
    hit(tool);expect(r.impact[0].material).toBe('plant')
    expect(r.plants[0].cuts).toBe(tool==='billhook'?0:1)
  }
  expect(repeat(true,false,'hands',true)).toBe('swing')
  expect(repeat(true,false,'hands',false)).toBeUndefined()
})

test('firm print values stay below the grass colour blend on repeated and overlapping blows',()=>{
  const {b,hit}=fixture()
  patch(p,1.5,1.5,k=>{b.depth[k]=t.firmDepth;update(b,k)})
  for(const x of [0,0,.4,-.28]){
    hit('rammer',{...p,x})
    expect(b.firmness[i]).toBe(1)
    let maximum=0
    patch(p,1.5,1.5,k=>{if(b.firmness[k]===1)maximum=Math.max(maximum,b.impression[k])})
    expect(maximum).toBeLessThan(.16)
  }
})

test('cut brush masks ramming and paving until it is gathered',()=>{
  const {r,b,hit,yes}=fixture()
  const a={...t.plants[1],...p}
  r.plants.push(a)
  hit('billhook')
  const q={x:r.brush[0].x,z:r.brush[0].z},k=sample(q)
  patch(q,1,1,j=>{b.depth[j]=t.firmDepth;update(b,j)})
  hit('rammer',q)
  expect(b.firmness[k]).toBe(0)
  r.stack.push(909)
  r.slabs.set(909,{vertices:box(.32,.32),height:.2})
  expect(fit(r,q).reason).toBe('plant')
  r.stack.pop()
  while(r.brush.some(a=>a.x<1)){
    yes({tool:'hands',target:'gather',point:q})
    advance(r,t.gatherMs)
    if(r.armful.length===t.armCapacity||!r.brush.some(a=>a.x<1))
      yes({tool:'hands',target:'discard',from:q,point:{x:4,z:q.z}})
  }
  hit('rammer',q)
  expect(b.firmness[k]).toBe(1)
  r.stack.push(909)
  expect(fit(r,q).reason).toBeUndefined()
})
