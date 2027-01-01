import {test,expect} from 'vitest'
import {tuning as t} from '../src/tuning.ts'
import {cut,discard,gather,type Plant} from '../src/rules/clearing.ts'
import {grow,along,stems,obstacles} from '../src/rules/limbs.ts'
import {apply} from '../src/rules/road.ts'
import {sample} from '../src/rules/bed.ts'
import {start} from './straight.ts'

const plant=(kind:number):Plant=>({...t.plants[kind],x:0,z:2})
const from={x:0,z:0}
test('seeded crowns, stems and forked branches have distinct silhouettes at real scale',()=>{
  for(let i=0;i<3;i++){
    const a=plant(i),limbs=grow(a,42)
    expect(limbs).toEqual(grow(plant(i),42))
    expect(limbs).not.toEqual(grow(plant(i),43))
    const branches=limbs.filter(l=>!l.trunk)
    expect(branches.length).toBeGreaterThanOrEqual([1,8,4][i])
    expect(branches.length).toBeLessThanOrEqual([1,12,6][i])
    if(i===2)expect(branches.every(a=>a.wood.length>2)).toBe(true)
    const wood=limbs.flatMap(l=>l.wood)
    const h=Math.max(...wood.map(s=>s.b.y+s.leaf))
    const d=Math.max(...wood.flatMap(s=>wood.map(q=>Math.hypot(s.b.x-q.b.x,s.b.z-q.b.z)+s.leaf+q.leaf)))
    expect(Math.abs(h-[.8,1,1.5][i])).toBeLessThan(.14)
    expect(Math.abs(d-[.7,1,1.8][i])).toBeLessThan(.25)
  }
})
test('a high sweep intersects only stems along its path, and the same wood is gathered and thrown',()=>{
  const a=plant(1),r=start(42),limbs=grow(a,42)
  const y=.5,hit=along(limbs[0].wood[0],y)
  const p={...hit,z:a.z+hit.z}
  const expected=limbs.map(l=>l.wood[0]).filter(s=>{
    const q=along(s,y)
    return Math.abs(q.z-hit.z)<=t.bladeDepth+s.radius&&Math.abs(q.x-hit.x)<=t.sliceRadius+s.radius
  })
  expect(expected.length).toBeLessThan(limbs.length)
  cut(r,a,p,{x:p.x,z:0})
  expect(r.brush.map(b=>b.wood![0].seed)).toEqual(expected.map(s=>s.seed))
  expect(r.brush[0].wood![0].a.y).toBe(y)
  expect(r.brush[0].wood![0].b).toEqual(expected[0].b)
  expect(a.cuts).toBe(limbs.length)
  const original=structuredClone(r.brush[0].wood)
  gather(r,r.brush[0])
  expect(r.armful[0].wood).toEqual(original)
  discard(r,from,a)
  expect(r.brush.find(s=>s.id===0)!.wood).toEqual(original)
})
test('low sweep leaves one grass crown which comes out in the first digging stroke',()=>{
  const r=start(42),a=plant(0)
  r.plants=[a];r.buried=[]
  cut(r,a,{...a,y:.44},from)
  expect(a.cuts).toBe(1)
  expect(r.brush).toHaveLength(1)
  cut(r,a,stems(a)[0],from)
  expect(a.crown).toBe(true)
  expect(r.brush).toHaveLength(2)
  gather(r,r.brush[0])
  discard(r,a,{x:6,z:2})
  apply(r,{tool:'spade',point:a,from,timeMs:0})
  expect(a.crown).toBe(false)
  expect(r.bed.depth[sample(a)]).toBeGreaterThan(0)
})
test('two hits on a thick branch, surviving limbs collide, trunk last',()=>{
  const r=start(42),a=plant(2),limbs=grow(a,42)
  const q=stems(a)[1],n=obstacles(a).length
  cut(r,a,q,from)
  expect(limbs[1].nick).toBeDefined()
  expect(r.brush).toHaveLength(0)
  cut(r,a,q,from)
  expect(r.brush).toHaveLength(1)
  expect(obstacles(a).length).toBeLessThan(n)
  expect(a.stump).toBeFalsy()
  expect(limbs.at(-1)!.trunk).toBe(true)
})
