// Action time only. Same seed, contract and low centre aim for each run.
// Stop once no part of the plant obstructs work. Do not time the road itself.
import assert from 'node:assert/strict'
import {planned} from '../src/rules/line.ts'
import {advance,apply,start} from '../src/rules/road.ts'
import {canPull,freeRoots,rooted,tangled} from '../src/rules/clearing.ts'
import {tuning as t} from '../src/tuning.ts'

function direct(){
  const r=start(42)
  for(const target of ['accept','poles'])assert.ok(apply(r,{tool:'hands',target}))
  const n=Math.ceil(t.gateDistance/t.maxStretch)
  for(let i=0;i<=n;i++)assert.ok(apply(r,{tool:'hands',target:'plant',point:{x:0,z:i*t.gateDistance/n}}))
  assert.ok(r.line.closed)
  assert.ok(apply(r,{tool:'hands',target:'leave',point:{x:-3,z:-2}}))
  return r
}
const site=direct(),inside=site.plants.filter(a=>planned(site,a))
console.log('inside',inside.length,t.plants.map(k=>inside.filter(a=>a.size===k.size).length))

for(const [kind,index] of [['grass',11],['rockrose',0],['lentisk',1]]){
  const r=direct(),a=r.plants[index],point={x:a.x,z:a.z},from={x:a.x-1.7,z:a.z}
  let timeMs=0,switches=0,tool
  const times={blow:[],grab:[],throw:[],dig:[],pull:[]}
  function act(name,order,ms){
    assert.ok(apply(r,{timeMs,...order}),name)
    if(tool&&tool!==order.tool)switches++
    tool=order.tool
    times[name].push(ms)
    advance(r,ms)
    timeMs+=ms
  }
  const discard=()=>act('throw',{tool:'hands',target:'discard',from,point:{x:from.x-3,z:from.z}},t.pickupMs)
  while(a.cuts){
    assert.ok(times.blow.length<20)
    act('blow',{tool:'billhook',aimed:index,point:{...point,y:.13},from},t.hookMs)
  }
  const pieces=r.brush.length
  for(const piece of [...r.brush])if(r.brush.includes(piece)){
    act('grab',{tool:'hands',target:'gather',point:{x:piece.x,z:piece.z}},t.pickupMs)
  }
  discard()
  while(a.crown||a.stump&&!canPull(r,a)){
    const n=times.dig.length
    assert.ok(n<8)
    const x=a.x+(a.stump?(n%2?-.20:.20):0)
    act('dig',{tool:'spade',point:{x,z:a.z},from},t.strokeMs)
    if(a.stump)console.log('free after stroke',n+1,freeRoots(r,a),!!a.pried)
  }
  if(a.stump){
    act('pull',{tool:'hands',target:'pull',id:index},t.pickupMs)
    discard()
  }
  assert.ok(!rooted(a,a)&&!tangled(r,a)&&!r.armful.length)
  console.log(kind,JSON.stringify({pieces,times,timeMs,actions:Object.values(times).flat().length,switches}))
}
