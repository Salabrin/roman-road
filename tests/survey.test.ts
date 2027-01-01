import {obstacles} from '../src/rules/limbs.ts'
import {test,expect} from 'vitest'
import {preview} from '../src/rules/line.ts'
import {apply,start,type Road} from '../src/rules/road.ts'
import {walkStep} from '../src/rules/walking.ts'
import {cut,stems} from '../src/rules/clearing.ts'
import {tuning as t} from '../src/tuning.ts'

test('walk through tufts and brush, around standing stems and stumps',()=>{
  const r=start(42)
  const [tuft,bush,tree]=t.plants.map(a=>({...a,x:0,z:4}))
  const approach=()=>{
    const p={x:0,z:2}
    walkStep(r,p,0,3)
    return p.z
  }
  r.plants=[tuft]
  expect(approach()).toBeCloseTo(5)
  r.plants=[bush]
  expect(approach()).toBeCloseTo(3.46,2)
  const n=bush.cuts
  for(const s of stems(bush))cut(r,bush,s,{x:0,z:2})
  expect(r.brush).toHaveLength(n)
  expect(approach()).toBeCloseTo(5)
  r.plants=[tree]
  for(let n=0;tree.cuts;n++){
    expect(n).toBeLessThan(16)
    const q={x:0,z:2}
    const wood=obstacles(tree)
    for(let step=0;step<60;step++){
      walkStep(r,q,0,.05)
      expect(wood.every(o=>Math.hypot(o.x-q.x,o.z-q.z)>=o.radius+t.playerRadius-1e-8)).toBe(true)
    }
    expect(q.z).toBeLessThan(5)
    if(q.z>=4)expect(Math.abs(q.x)).toBeGreaterThan(t.playerRadius)
    cut(r,tree,stems(tree)[0],{x:0,z:2})
  }
  const stopped=approach()
  expect(stopped).toBeGreaterThan(3.4)
  expect(stopped).toBeLessThan(3.8)
  const side={x:-.5,z:2}
  walkStep(r,side,0,3)
  expect(side.z).toBeCloseTo(5)
})

function take(){
  const r=start(42)
  for(const target of ['accept','poles'] as const)expect(apply(r,{tool:'hands',target})).toBe(true)
  return r
}
const set=(r:Road,x:number,z:number)=>apply(r,{tool:'hands',target:'plant',point:{x,z}})
test('first gate is explicit and carries no span, then measure the actual clamped line',()=>{
  const r=take()
  expect(r.line.nodes).toHaveLength(0)
  expect(preview(r,{x:5,z:1})).toMatchObject({reason:'start',stretches:[],length:0})
  expect(set(r,5,1)).toBe(false)
  expect(r.line.poles).toBe(t.bundle)
  expect(set(r,.15,.25)).toBe(true)
  expect(r.line.nodes).toEqual([{x:0,z:0}])
  expect(r.line.length).toBe(0)
  expect(preview(r,{x:0,z:2.99}).reason).toBe('short')
  expect(set(r,0,2.99)).toBe(false)
  expect(set(r,0,3)).toBe(true)
  expect(preview(r,{x:8,z:3}).reason).toBe('sharp')
  expect(set(r,0,30)).toBe(true)
  expect(r.line.nodes.at(-1)).toEqual({x:0,z:13})
  expect(r.line.stretches[1].length).toBe(10)
  expect(set(r,0,23)).toBe(true)
  expect(set(r,0,r.line.end)).toBe(true)
  expect(r.line.closed).toBe(false)
  expect(r.line.length).toBe(33)
  expect(set(r,0,r.line.end-1)).toBe(true)
  expect(r.line.closed).toBe(true)
  expect(r.line.length).toBeCloseTo(r.line.end)
})
test('new and recovered bundles continue from the last stake, edges test the full width',()=>{
  const r=take()
  set(r,0,0)
  expect(set(r,8,5)).toBe(true)
  for(const target of ['bundle','poles'] as const){
    expect(apply(r,{tool:'hands',target:'leave',point:{x:6,z:5}})).toBe(true)
    expect(apply(r,{tool:'hands',target,id:0})).toBe(true)
    expect(preview(r,{x:14,z:9})).toMatchObject({a:{x:8,z:5},legal:false,reason:'site'})
    expect(set(r,14,9)).toBe(false)
    expect(r.line.nodes).toHaveLength(2)
  }
})

test('four taut or nearly taut spans reach the gate and a repair respects both cords',()=>{
  const r=take()
  for(const z of [0,10,20,30,t.gateDistance])expect(set(r,0,z)).toBe(true)
  expect(r.line.closed).toBe(true)
  expect(r.line.stretches).toHaveLength(4)
  expect(apply(r,{tool:'hands',target:'leave',point:{x:-1,z:20}})).toBe(true)
  expect(apply(r,{tool:'hands',target:'unplant',id:2})).toBe(true)
  const v=preview(r,{x:4,z:20})
  expect(v.b).toEqual({x:0,z:20})
  expect(set(r,4,20)).toBe(true)
  expect(r.line.closed).toBe(true)
  expect(r.line.stretches.every(s=>s.length<=t.maxStretch)).toBe(true)
})

test('a nearby aim cannot stretch a cord to a gate just beyond ten metres',()=>{
  const r=take()
  for(const z of [0,10,20,29])expect(set(r,0,z)).toBe(true)
  const v=preview(r,{x:0,z:t.gateDistance})
  expect(v.snap).toBe(false)
  expect(v.b.z).toBeCloseTo(39)
  expect(set(r,0,t.gateDistance)).toBe(true)
  expect(r.line.closed).toBe(false)
})

test('pull into the carried bundle, rewind the cord and repair only the two adjacent stretches',()=>{
  function replay(){
    const r=take(), l=r.line
    const pull=(id:number)=>apply(r,{tool:'hands',target:'unplant',id})
    for(const z of [0,8,16,24,32,t.gateDistance])expect(set(r,0,z)).toBe(true)
    const held=l.poles
    expect(held).toBeGreaterThan(0)
    expect(pull(5)).toBe(true)
    expect(l.closed).toBe(false)
    expect(l.poles).toBe(held+1)
    expect(preview(r,{x:0,z:39}).a).toEqual({x:0,z:32})
    expect(pull(4)).toBe(true)
    expect(l.poles).toBe(held+2)
    expect(preview(r,{x:0,z:32}).a).toEqual({x:0,z:24})
    expect(set(r,0,32)).toBe(true)
    expect(set(r,0,t.gateDistance)).toBe(true)
    const before=l.stretches
    expect(pull(2)).toBe(true)
    expect(l.poles).toBe(held+1)
    expect(l.stretches).toEqual([before[0],before[3],before[4]])
    expect(l.missing).toBe(2)
    expect(pull(3)).toBe(false)
    expect(set(r,1,16)).toBe(true)
    expect(l.closed).toBe(true)
    expect(l.stretches).toHaveLength(5)
    expect(l.poles).toBe(held)
    expect(pull(0)).toBe(false)
    expect(apply(r,{tool:'hands',target:'leave',point:{x:1,z:37.5}})).toBe(true)
    expect(apply(r,{tool:'spade',timeMs:0,point:{x:0,z:37.5},from:{x:1,z:37.5}})).toBe(true)
    expect(apply(r,{tool:'hands',target:'bundle',id:0})).toBe(true)
    expect(l.dug.has(4)).toBe(true)
    const revision=l.revision
    expect(pull(4)).toBe(false)
    expect(pull(5)).toBe(false)
    expect(l.revision).toBe(revision)
    expect(l.poles).toBe(held)
    expect(l.bundles).toHaveLength(0)
    return l
  }
  expect(replay()).toEqual(replay())
})
