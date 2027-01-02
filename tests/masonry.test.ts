import {patch} from '../src/rules/bed.ts'
import {start} from './straight.ts'
import { test, expect } from 'vitest'
import { apply, advance, type Road, type Order } from '../src/rules/road.ts'
import { areaOf, layers, cut, width, overlap, at, box, rough, roughHeight } from '../src/rules/polygon.ts'
import { fit, pavedLength, walkingSpeed, pavedAt } from '../src/rules/paving.ts'
import { sandAt, pixel, rebuild } from '../src/rules/joints.ts'
import { tuning as t } from '../src/tuning.ts'

function ready(){
  const r=start(42)
  r.plants.length=r.buried.length=0
  patch({x:0,z:t.length/2},t.width/2,t.length/2,i=>{
    r.bed.depth[i]=t.firmDepth
    r.bed.firmness[i]=1
    r.bed.heights[i]=-t.firmDepth
  })
  return r
}
function yes(r:Road,o:Order){expect(apply(r,o),JSON.stringify(o)).toBe(true)}
const hammer=(timeMs:number):Order=>({tool:'hammer',timeMs,facing:{x:0,z:1}})
const move:Order={tool:'hands',target:'block'}
const load:Order={tool:'hands',target:'load'}
const take=(id:number):Order=>({tool:'hands',target:'loose',id})

test('empty block moves more slowly, refuses a ledge, loaded block stays put and only it can split',()=>{
  const r=ready()
  expect(apply(r,hammer(0))).toBe(false)
  yes(r,move)
  expect(walkingSpeed(r,r.block,t.speed,1000)).toBeLessThan(t.speed)
  expect(apply(r,{tool:'hands',target:'set',point:{x:2.4,z:2}})).toBe(false)
  yes(r,{tool:'hands',target:'set',point:{x:3.3,z:2}})
  r.physics.putDown(0,{x:4,z:3},0)
  advance(r,1400)
  expect(apply(r,hammer(0))).toBe(false)
  yes(r,take(0))
  expect(apply(r,{tool:'hands',target:'pave',point:{x:0,z:1}})).toBe(false)
  yes(r,load)
  expect(apply(r,move)).toBe(false)
  yes(r,hammer(0))
  expect(r.loose.length).toBe(0)
  expect(apply(r,hammer(t.hammerMs-1))).toBe(false)
  const pieces=layers(r.seed,0)
  for(let i=1;i<pieces.length;i++){
    if(i>1)yes(r,hammer(r.ready.hammer))
    yes(r,hammer(r.ready.hammer))
    advance(r,450)
    expect(r.loose).toHaveLength(i+Number(i===pieces.length-1))
    expect(r.slabs.get(r.loose[i-1].id)).toEqual(pieces[i-1])
  }
  expect(r.block.load).toBeNull()
  advance(r,2400)
  expect(r.slabs.get(r.loose.at(-1)!.id)).toEqual(pieces.at(-1))
  const s=r.loose[0],before=r.slabs.get(s.id)!
  yes(r,take(s.id))
  yes(r,load)
  yes(r,hammer(r.ready.hammer))
  expect(r.block.crack).toBeTruthy()
  expect(r.block.load).toBe(s.id)
  yes(r,hammer(r.ready.hammer))
  expect(r.block.load).toBeNull()
  const halves=r.loose.slice(-2).map(a=>r.slabs.get(a.id)!)
  expect(halves.reduce((n,h)=>n+areaOf(h.vertices),0)).toBeCloseTo(areaOf(before.vertices),10)
  yes(r,move)
})

test('seeded full-width convex layers are distinct and conserve volume, cuts respect the minimum',()=>{
  const seen=new Set<string>()
  for(let i=0;i<150;i++){
    const parts=layers(42,i), stone=rough(42,i)
    expect([2,3]).toContain(parts.length)
    expect(parts.reduce((n,p)=>n+areaOf(p.vertices)*p.height,0)).toBeCloseTo(areaOf(stone)*roughHeight(42,i),10)
    expect(new Set(parts.map(p=>areaOf(p.vertices))).size).toBe(parts.length)
    expect(new Set(parts.map(({vertices:v})=>v.map((p,i)=>Math.round(1e4*Math.hypot(p.x-v[0].x,p.z-v[0].z)/Math.sqrt(areaOf(v)))).join())).size).toBe(parts.length)
    for(const {vertices:v,height} of parts){
      expect(Math.abs(height-t.firmDepth)).toBeLessThanOrEqual(0.02)
      expect([5,6,7]).toContain(v.length)
      for(let k=0;k<v.length;k++){
        const a=v[k],b=v[(k+1)%v.length],c=v[(k+2)%v.length]
        expect((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)).toBeGreaterThan(0)
      }
      expect(seen.has(JSON.stringify(v))).toBe(false)
      seen.add(JSON.stringify(v))
    }
  }
  let v=box(0.48,0.48)
  for(let i=0;i<2;i++){
    v=cut(v,{x:1,z:0})![0]
    expect(width(v)).toBeCloseTo(0.48/2**(i+1))
  }
  expect(cut(v,{x:1,z:0})).toBeUndefined()
})

function offer(r:Road,id:number,v=box(0.5,0.5)){
  r.slabs.set(id,{vertices:v,height:0.1})
  r.stack.push(id)
}
test('freely aimed polygon slides to a neighbour or verge within limits and never overlaps after placement',()=>{
  const r=ready()
  offer(r,401)
  const p={x:0.32,z:2.3}
  yes(r,{tool:'hands',target:'pave',point:p})
  offer(r,402)
  const q={x:0.94,z:2.35}
  const a=fit(r,q,0.2)
  expect(a.reason).toBeUndefined()
  expect(a.x).toBeCloseTo(p.x+0.5+t.joint)
  expect(a.angle).toBeCloseTo(0)
  expect(fit(r,p).reason).toBe('overlap')
  expect(fit(r,{x:2.399,z:1}).reason).toBe('edge')
  expect(fit(r,{x:2.08,z:1}).x).toBeCloseTo(2.4-0.25-t.joint)
  yes(r,{tool:'hands',target:'pave',point:q,angle:0.2})
  expect(r.paving[1].vertices).toEqual(a.vertices)
  yes(r,{tool:'hands',target:'paved',id:402})
  for(let i=0;i<120;i++){
    const trial=fit(r,{x:0.82+0.13*Math.sin(i),z:2+0.3*Math.cos(i)},i/11)
    if(!trial.reason) expect(overlap(trial.vertices,r.paving[0].vertices)).toBe(false)
  }
})

test('joints fill to the limit, a wider hole stops full-width progress, lifting reopens it',()=>{
  const r=ready()
  function add(x:number,z:number,w:number,h:number){
    r.paving.push({id:r.paving.length,x,z,angle:0,vertices:at(box(w,h),{x,z},0)})
  }
  for(const x of [-1.35,1.35]) add(x,1,2.1,1)
  add(0,0.6,0.54,0.2)
  add(0,1.4,0.54,0.2)
  for(const x of [-1.6,-.8,.8,1.6])rebuild(r,{x,z:1})
  rebuild(r,{x:0,z:1})
  expect(sandAt(r,{x:0.29,z:0.6})).toBe(true)
  expect(sandAt(r,{x:0,z:1})).toBe(false)
  const gap=pavedLength(r)
  expect(gap).toBeLessThan(0.55)
  offer(r,408,box(0.53,0.53))
  yes(r,{tool:'hands',target:'pave',point:{x:0,z:1}})
  expect(pavedLength(r)).toBeCloseTo(1,1)
  expect(pavedAt(r,{x:0,z:1})?.id).toBe(408)
  yes(r,{tool:'hands',target:'paved',id:408})
  expect(pavedLength(r)).toBeCloseTo(gap)
})

test('sand through 12 cm, packing to 25 cm, then bare',()=>{
  for(const d of [0.11,0.12,0.14,0.25,0.26,0.30]){
    const r=ready()
    for(const x of [-0.25-d/2,0.25+d/2]) r.paving.push({x,z:1,id:r.paving.length,angle:0,vertices:at(box(0.5,0.5),{x,z:1},0)})
    rebuild(r,{x:0,z:1})
    expect(sandAt(r,{x:0,z:1})).toBe(d<=t.packLimit)
    expect(r.joints.grid[pixel({x:0,z:1})]).toBe(d<=0.12?2:d<=0.25?3:0)
  }
})

test('orders replay the block, split, physical slides and placement exactly',()=>{
  function run(){
    const r=ready()
    r.physics.putDown(12,{x:3,z:3},0)
    yes(r,take(12))
    yes(r,load)
    for(let i=0;i<2*(r.raw.get(12)!.layers.length-1);i++){
      yes(r,hammer(i*t.hammerMs))
      advance(r,1200)
    }
    for(const x of [0,0.75]){
      yes(r,take(r.loose[0].id))
      yes(r,{tool:'hands',target:'pave',point:{x,z:2},angle:0.23})
    }
    return [r.paving,r.block,r.loose,r.slabs,r.joints.runs]
  }
  expect(run()).toEqual(run())
})

test('thin slabs settle in a stack, can be lifted and tossed without changing size',()=>{
  const r=ready(),point={x:3.5,z:3}
  const parts=layers(42,15)
  for(const [i,slab] of parts.entries()){
    r.slabs.set(401+i,slab)
    r.physics.putDown(401+i,point,parts.slice(0,i).reduce((n,s)=>n+s.height,0))
    advance(r,2000)
  }
  const last=r.loose.at(-1)!
  expect(last.y+last.height/2).toBeCloseTo(parts.reduce((n,s)=>n+s.height,0),2)
  yes(r,take(last.id))
  yes(r,{tool:'hands',target:'toss',from:point,point:{x:3.6,y:0,z:6}})
  advance(r,2500)
  expect(r.loose.at(-1)!.z).toBeGreaterThan(4)
  expect(r.slabs.get(last.id)).toEqual(parts.at(-1))
})

test('a cut-away corner is free even inside the box around a loose slab',()=>{
  const r=ready()
  r.slabs.set(701,{vertices:[{x:-0.3,z:-0.3},{x:0.3,z:-0.3},{x:0.3,z:0.3}],height:0.1})
  r.physics.putDown(701,{x:0,z:2},-t.firmDepth)
  offer(r,702,box(0.15,0.15))
  expect(fit(r,{x:0,z:2}).reason).toBe('stone')
  expect(fit(r,{x:-0.18,z:2.18}).reason).toBeUndefined()
})

test('flush joints close at both ends and reopen on lifting',()=>{
  for(const sign of [-1,1]){
    const r=ready()
    offer(r,999)
    const p={x:2.1,z:sign<0?0.32:t.length-0.32}
    const q={x:2.39,z:sign<0?0.01:t.length-0.01}
    yes(r,{tool:'hands',target:'pave',point:p})
    expect(sandAt(r,q)).toBe(true)
    yes(r,{tool:'hands',target:'paved',id:999})
    expect(sandAt(r,q)).toBe(false)
  }
})

test('slabs stay rigid through slide, lay and lift, deep overlaps and corners refuse',()=>{
  const r=ready()
  offer(r,901,box(0.6,0.6))
  yes(r,{tool:'hands',target:'pave',point:{x:0,z:2}})
  const v=layers(42,10)[0].vertices
  const before=structuredClone(v)
  offer(r,902,v)
  for(const point of [{x:0.19,z:2},{x:2.39,z:0.01}]){
    expect(apply(r,{tool:'hands',target:'pave',point})).toBe(false)
    expect(r.held).toBe(902)
  }
  yes(r,{tool:'hands',target:'pave',point:{x:0.7,z:2},angle:0.1})
  const p=r.paving[1]
  expect(p.vertices).toEqual(at(before,p,p.angle))
  yes(r,{tool:'hands',target:'paved',id:902})
  expect(r.slabs.get(902)!.vertices).toEqual(before)
  const small=ready()
  offer(small,901,box(0.16,0.6))
  for(const x of [-0.3275,0.3275]){
    const p={x,z:2}
    small.paving.push({...p,id:small.paving.length,angle:0,vertices:at(box(0.5,1.5),p,0)})
  }
  // 15.5 cm between faces minus two joints leaves 9.1 cm, over
  // half of this 16 cm slab but narrower than the minimum.
  expect(fit(small,{x:0,z:2}).reason).toBe('overlap')
})

test('four slabs, never a fifth or a rough stone, come off the top in order',()=>{
  const r=ready()
  for(let i=0;i<6;i++){
    if(i<5) r.slabs.set(600+i,layers(42,i)[0])
    r.physics.putDown(600+i,{x:3.4,z:i+1},0)
    expect(apply(r,take(600+i))).toBe(i<4)
  }
  expect(r.stack).toEqual([600,601,602,603])
  expect(walkingSpeed(r,{x:0,z:1},t.speed,1000)).toBeCloseTo(t.speed*.55)
  yes(r,{tool:'hands',target:'pave',point:{x:0,z:2}})
  expect(r.paving[0].id).toBe(603)
  expect(apply(r,take(605))).toBe(false)
  yes(r,{tool:'hands',target:'toss',from:{x:3,z:8},point:{x:3,z:8,y:0}})
  expect(r.loose.at(-1)!.id).toBe(602)
  expect(r.held).toBe(601)
  yes(r,{tool:'hands',target:'drop',point:{x:4,z:10}})
  expect(r.stack).toEqual([600])
  yes(r,take(601))
  yes(r,{tool:'hands',target:'pile',point:{x:4,z:10}})
  expect(r.stack).toEqual([])
  expect(r.loose.slice(-2).map(s=>s.id)).toEqual([600,601])
  expect(r.loose.at(-1)!.y).toBeGreaterThan(r.loose.at(-2)!.y)
})

test('multi-face placements remain convex, clear both neighbours and replay with the same stack',()=>{
  function run(){
    const r=ready()
    for(const [x,z,w,h] of [[-0.43,2,0.6,1.5],[0.2,1.5,0.65,0.6]]){
      r.paving.push({x,z,id:r.paving.length,angle:0,vertices:at(box(w,h),{x,z},0)})
    }
    offer(r,920)
    offer(r,921,box(0.72,0.72))
    const point={x:0.32,z:2.23}
    const preview=fit(r,point)
    expect(preview.reason).toBeUndefined()
    yes(r,{tool:'hands',target:'pave',point})
    const v=r.paving[2].vertices
    expect(v).toEqual(preview.vertices)
    expect(r.paving.slice(0,2).every(s=>!overlap(v,s.vertices))).toBe(true)
    for(let i=0;i<v.length;i++){
      const a=v[i],b=v[(i+1)%v.length],c=v[(i+2)%v.length]
      expect((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)).toBeGreaterThan(0)
    }
    return {v,stack:r.stack,slabs:r.slabs,sand:r.joints.runs}
  }
  expect(run()).toEqual(run())
})
