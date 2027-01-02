import {test,expect} from 'vitest'
import {tuning as t} from '../src/tuning.ts'
import {sweep,cut,canPull,rooted,cuttingCues,armfulAt,discard,gather,type Plant} from '../src/rules/clearing.ts'
import {grow,along,stems,obstacles} from '../src/rules/limbs.ts'
import {apply,advance} from '../src/rules/road.ts'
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
test('one hit on a thick branch, surviving limbs and trunk still collide',()=>{
  const r=start(42),a=plant(2),limbs=grow(a,42)
  const q=stems(a)[1],n=obstacles(a).length
  const thick=limbs[1],seed=thick.wood[0].seed
  cut(r,a,q,from)
  expect(thick.nick).toBeUndefined()
  expect(r.brush.filter(b=>b.wood![0].seed===seed)).toHaveLength(1)
  expect(obstacles(a).length).toBeLessThan(n)
  expect(a.stump).toBeFalsy()
  expect(limbs.at(-1)!.trunk).toBe(true)
})

test('25 cm sweep, closest wood only on a miss, no height or plant jumps',()=>{
  const point={x:0,y:.45,z:2}
  function pole(x:number,z:number):Plant{
    return {x,z:2+z,size:.88,cuts:1,limbs:[{wood:[{
      a:{x:0,y:0,z:0},b:{x:0,y:1,z:0},leaf:.1,radius:.01,seed:x+z
    }]}]}
  }
  const edge=t.bladeDepth+.01
  expect(t.bladeDepth*2).toBe(.25)
  for(const sign of [-1,1]){
    expect(sweep([pole(0,sign*edge)],point,from).hits).toHaveLength(1)
    expect(sweep([pole(0,sign*(edge+.001))],point,from).hits).toHaveLength(0)
    expect(sweep([pole(sign*(t.sliceRadius+.01),0)],point,from).hits).toHaveLength(1)
    expect(sweep([pole(sign*(t.sliceRadius+.011),0)],point,from).hits).toHaveLength(0)
  }
  const both=[pole(0,.1),pole(.2,.03),pole(.2,.19)]
  const direct=sweep(both,point,from,2)
  expect(direct.shifted).toBe(false)
  expect(direct.hits.map(h=>h.plant)).toEqual(both.slice(0,2))
  const mixed=[pole(0,edge+.25),pole(.03,edge+.24)]
  const assisted=sweep(mixed,point,from,0)
  expect(assisted.shifted).toBe(true)
  expect(assisted.centre).toEqual({...point,z:2.25})
  expect(assisted.hits.map(h=>h.plant)).toEqual([mixed[0]])
  mixed[0].z+=.001
  expect(sweep(mixed,point,from,0).hits).toHaveLength(0)
  expect(sweep(mixed,{...point,y:1.01},from,1).hits).toHaveLength(0)
})

test('predicted severances equal fallen wood through repeated swings from many angles',()=>{
  const r=start(42)
  for(const index of [56,6,52]){
    const original=r.plants[index]
    let cuts=0,misses=0
    for(let i=0;i<120;i++){
      const a=structuredClone(original)
      const point={x:a.x+.61*Math.sin(i*2.3),z:a.z+.48*Math.cos(i),y:.09+(i%14)*.087}
      const from={x:a.x-2*Math.cos(i*.64),z:a.z+2*Math.sin(i*.64)}
      for(let hit=0;hit<2;hit++){
        const before=structuredClone(a)
        const preview=sweep([a],point,from,0)
        expect(a).toEqual(before)
        const cues=cuttingCues(preview)
        const expected=cues.filter(c=>c.kind==='cut').map(c=>c.wood.map(s=>s.seed).sort())
        expect(cues.filter(c=>c.kind==='notch').length).toBe(preview.hits.filter(h=>!h.sever).length)
        if(!preview.hits.length && a.cuts){
          expect(cues.map(c=>c.kind)).toEqual(['guide'])
          expect(a.limbs!.some(l=>l.wood===cues[0].wood)).toBe(true)
        }else if(!expected.length&&a.cuts)expect(preview.guide?.limb.trunk).toBe(true)
        else expect(preview.guide).toBeUndefined()
        r.brush=[]
        cut(r,a,point,from)
        expect(r.brush).toHaveLength(expected.length)
        r.brush.forEach((b,j)=>expect(b.wood!.map(s=>s.seed).sort()).toEqual(expected[j]))
        cuts+=expected.length
        if(!preview.hits.length){misses++;expect(a).toEqual(before)}
      }
    }
    expect(cuts).toBeGreaterThan(0)
    expect(misses).toBeGreaterThan(0)
  }
})

test('leaf height above wood leaves plant and brush intact, assisted orders replay exactly',()=>{
  function run(){
    const r=start(42),a=r.plants[6]
    const top=Math.max(...a.limbs!.flatMap(l=>l.wood.map(s=>s.b.y)))
    const before=structuredClone(a)
    const strike=(y:number)=>apply(r,{tool:'billhook',timeMs:r.ready.billhook,aimed:6,
      from:{x:a.x,z:a.z-2},point:{x:a.x,z:a.z-.26,y}})
    expect(strike(top+.01)).toBe(true)
    expect(a).toEqual(before)
    expect(r.brush).toHaveLength(0)
    expect(strike(.13)).toBe(true)
    expect(r.brush.length).toBeGreaterThan(0)
    return [a,r.brush,r.ready,r.impact]
  }
  expect(run()).toEqual(run())
})

test('a low rockrose sweep leaves no root and only fitting pieces within 1.5 m stir',()=>{
  const r=start(42),a=r.plants[0],n=a.cuts
  cut(r,a,{...a,y:.13},{x:a.x-2,z:a.z})
  expect(r.brush).toHaveLength(n)
  expect(rooted(a,a)).toBe(false)
  const p={x:0,z:1}
  r.brush.push({...r.brush[0],id:101,x:1.5,z:1},{...r.brush[0],id:102,x:1.501,z:1})
  const armful=armfulAt(r,p)
  for(const next of armful){
    expect(gather(r,p)).toBe(true)
    expect(r.armful.at(-1)).toBe(next)
    advance(r,t.gatherMs)
  }
  expect(gather(r,p)).toBe(false)
  expect(r.armful).toEqual(armful)
  expect(r.armful).toHaveLength(8)
  discard(r,p,{x:-4,z:1})
  expect(armfulAt(r,p).map(a=>a.id)).toContain(101)
  expect(armfulAt(r,p).map(a=>a.id)).not.toContain(102)
})

test('two low swings at 300 ms fell the whole lentisk, with its original wood, in one replayable piece',()=>{
  function run(){
    const r=start(42),a=r.plants[1]
    const seeds=a.limbs!.flatMap(l=>l.wood.map(s=>s.seed)).sort()
    const blow={tool:'billhook',point:{x:a.x,z:a.z,y:.12},aimed:1,from:{x:a.x-2,z:a.z}} as const
    const cue=()=>cuttingCues(sweep(r.plants,blow.point,blow.from,blow.aimed))
    expect(cue().map(c=>c.kind)).toEqual(['notch'])
    expect(apply(r,{...blow,timeMs:0})).toBe(true)
    expect(cue().map(c=>c.kind)).toEqual(['cut'])
    expect(a.limbs!.find(l=>l.trunk)!.nick).toBeDefined()
    expect(r.brush).toHaveLength(0)
    expect(apply(r,{...blow,timeMs:299})).toBe(false)
    expect(apply(r,{...blow,timeMs:300})).toBe(true)
    expect(a.cuts).toBe(0)
    expect(cue()).toEqual([])
    expect(a.stump).toBe(true)
    expect(r.brush).toHaveLength(1)
    expect(r.brush[0].wood!.map(s=>s.seed).sort()).toEqual(seeds)
    expect(gather(r,r.brush[0])).toBe(false)
    expect(r.armful).toHaveLength(0)
    expect(canPull(r,a)).toBe(false)
    expect(apply(r,{tool:'spade',point:{x:a.x+.2,z:a.z},from:blow.from,timeMs:600})).toBe(true)
    expect(a.pried).toBe(true)
    expect(apply(r,{tool:'hands',target:'pull',id:1})).toBe(true)
    return [a,r.armful,r.brush,r.ready,r.biteSeed,r.soil.flights]
  }
  expect(run()).toEqual(run())
})

test('pull at half the ring dug, or 31 percent after prying',()=>{
  const r=start(42),a=r.plants[1]
  a.stump=true
  for(const pried of [true,false]){
    a.pried=pried
    const threshold=pried?.31:.50
    for(const delta of [-.001,.001]){
      r.bed.depth.fill(t.firmDepth*(threshold+delta))
      expect(canPull(r,a)).toBe(delta>0)
    }
  }
})

test('a lentisk miss guides to the trunk regardless of the closest leaf',()=>{
  const a=plant(2),limbs=grow(a,42)
  const tip=limbs[1].wood[2].b
  const plan=sweep([a],{x:tip.x,y:2,z:a.z+tip.z},from,0)
  expect(plan.hits).toEqual([])
  expect(plan.guide?.limb).toBe(limbs.find(l=>l.trunk))
  expect(plan.shifted).toBe(false)
})

test('a bare 30 cm below the forks and one blow per branch on seeded lentisks',()=>{
  const r=start(42)
  for(let seed=0;seed<100;seed++){
    const a=plant(2),limbs=grow(a,seed)
    for(const l of limbs.filter(l=>!l.trunk)){
      expect(l.wood[0].a.y-l.wood[0].radius).toBeGreaterThanOrEqual(.30)
      for(const s of l.wood)expect(s.b.y-s.leaf).toBeGreaterThan(.30)
      const q=along(l.wood[0],.46)
      const hits=sweep([a],{...q,z:a.z+q.z},from,0).hits
      expect(hits.some(h=>h.limb===l&&h.sever)).toBe(true)
    }
    cut(r,a,{...a,y:.12},from)
    expect(a.stump).toBeFalsy()
    cut(r,a,{...a,y:.30},from)
    expect(a.stump).toBe(true)
  }
})
