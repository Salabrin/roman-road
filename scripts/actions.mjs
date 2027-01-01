import assert from 'node:assert/strict'
import {tuning as t} from '../src/tuning.ts'
import {along} from '../src/rules/limbs.ts'

export async function actions({go,look,check,read,aim,tool,input,click,tick,snap,quarterTurns}){
  async function pace(name,f){
    for(let j=0;j<5;j++)await tick(100)
    await look(0,.25)
    const a=await read()
    await input('walk','KeyD',80)
    const b=await read()
    const factor=(b.x-a.x)/(.08*t.speed)
    console.log('speed',name,factor)
    assert.ok(Math.abs(factor-f)<.02,name)
    await input('walk','KeyA',80)
    await tick(100)
  }
  await pace('poles',1)
  await go(-2.7,4.8)
  await aim(0,6)
  await click()
  await check(s=>s.nodes.length===2,'survey')
  await tool(1)
  async function clear(i,name){
    const a=(await read()).obstacles[i]
    await go(a.x,a.z-2.15)
    await aim(a.x,a.z,.5)
    await snap(name+'-whole')
    const top=a.limbs[0].wood[a.size===.68?1:0]
    const high=along(top,a.size===.68?.51:a.size>1?.72:.49)
    let blows=0
    async function sweep(p){
      const s=await aim(p.x,p.z,p.y)
      if(!s.inReach)console.log('far',s.x,s.z,p,s.point)
      await click(250)
      await tick(260)
      await tick(240)
      blows++
    }
    const count=(await read()).brush.length
    for(let n=0;n<4&&(await read()).brush.length===count;n++)await sweep({x:a.x+high.x,z:a.z+high.z,y:high.y})
    const half=await check(s=>s.obstacles[i].cuts>0&&s.brush.length>count,name+' high')
    console.log(name,'severed at',half.brush.at(-1).pivot)
    await aim(a.x,a.z,.44)
    await snap(name+'-half')
    for(let n=0;n<22;n++){
      const s=await read()
      if(!s.obstacles[i].cuts)break
      const point=s.stems[i].sort((a,b)=>a.z-b.z)[0]
      if(point.y>.25){
        const q=along(s.obstacles[i].limbs[point.bit-1].wood[0],.408)
        Object.assign(point,{x:a.x+q.x,z:a.z+q.z,y:q.y})
      }
      else if(point.y>.14)point.y=.13
      await sweep(point)
    }
    const done=await check(s=>!s.obstacles[i].cuts,name+' low')
    console.log('blows',name,blows,'pieces',done.brush.length-count)
    await go(a.x-1.45,a.z-.82)
    await aim(a.x,a.z+.42,.14)
    await snap(name+'-cut')
  }
  await clear(56,'grass')
  await clear(52,'lentisk')
  await clear(6,'rockrose')
  await tool(4)
  const find=(await read()).buried[0]
  const {x,z}=find
  await go(-2.55,2.1)
  for(let n=0;n<8;n++){
    const s=await read()
    const b=s.brush.find(q=>Math.hypot(q.x-x,q.z-z)<1.3)
    if(!b)break
    for(const q of b.tips.sort((a,b)=>b.y-a.y)){
      const hit=await aim(q.x,q.z,q.y)
      if(hit.target?.kind==='brush'&&hit.inReach)break
    }
    await click(400)
    const got=await check(p=>p.arm>0,'gather')
    if(!n)await pace('brush',1)
    await aim(-7,2)
    await click(500)
    assert.ok(got.arm)
  }
  await tool(2)
  const before=(await read()).dimensions
  console.log('buried',find,before)
  for(const [dx,dz] of [[0,0],[0,0],[-.35,0],[.35,0],[0,.32],[0,-.32],[.4,.36],[-.45,.35],[0,0]]){
    await aim(x+dx,z+dz,-.08)
    await click(400)
    await tick(470)
    if((await read()).stone.kind==='loose')break
  }
  await tool(4)
  await aim(x,z,-.05)
  await tick(400)
  const freed=await check(p=>p.stone.kind==='loose','dug free')
  await snap('dug')
  await click(147)
  await snap('lifting')
  await tick(240)
  const held=await check(p=>p.held===0,'dug in hands')
  await snap('dug-held')
  await pace('dug',.9)
  await quarterTurns('dug')
  await aim(-2.55,2.85)
  await click(140)
  await snap('lowering')
  await tick(500)
  const down=await check(p=>p.held===null&&p.loose.some(a=>a.id===0),'down')
  for(const s of [freed,held,down]){
    console.log('dimensions',s.dimensions)
    before.forEach((v,k)=>assert.ok(Math.abs(v-s.dimensions[k])<1e-5))
  }
  const {b,block}=down
  await tool(5)
  await go(b.x-2.32,b.z)
  await aim(b.x,b.z,.85)
  await input('down')
  for(let i=0;i<6;i++){await tick(280);await tick(225)}
  await input('up')
  await tick(2100)
  await tool(4)
  const rock=(await read()).loose.find(a=>a.id===b.nextStone)
  assert.ok(rock,'mined')
  await go(rock.x,rock.z-1.25)
  await aim(rock.x,rock.z,rock.y)
  await click(390)
  await check(p=>p.held===rock.id,'quarry block')
  await pace('quarry',.5)
  await quarterTurns('quarry')
  await go(block.x,block.z-1.92)
  await aim(block.x,block.z,.59)
  await click(420)
  await check(p=>p.block.load===rock.id,'loaded')
  await aim(block.x+.17,block.z,1)
  await snap('uncut')
  await input('down')
  const n=Math.round(rock.height/t.bedRise)
  for(let k=0;k<n*2;k++){
    await tick(255)
    const s=await read()
    assert.equal(!!s.block.crack,k%2===0)
    assert.equal(s.loose.length,1+Math.floor((k+1)/2))
    await tick(165)
    if(k===0)await snap('crack')
    if(k===1)await snap('part')
    if(k===1){
      await input('up')
      await tick(1400)
      const fallen=(await read()).loose.find(s=>s.id===block.next)
      assert.ok(fallen&&fallen.y<t.blockHeight&&fallen.x>block.x+t.blockWidth/2)
      await aim(block.x+.24,block.z,.7)
      await snap('fall')
      await aim(block.x,block.z,.53)
      await input('down')
    }else await tick(45)
  }
  await input('up')
  await tick(2500)
  const split=await check(p=>p.block.load===null&&p.loose.length===n+1,'whole split')
  console.log('pile',split.loose.map(a=>[a.id,a.x,a.y,a.z]))
  await aim(block.x+.4,block.z,.4)
  await snap('pile')
  await aim(block.x,block.z,.52)
  await click(370)
  await check(s=>s.block.carried,'bench')
  await pace('bench',.4)
  await go(4.4,2.4)
  await aim(4.45,3.43)
  await click(440)
  await check(s=>!s.block.carried,'bench down')
  await pace('empty',1)
  for(let i=0;i<4;i++){
    const s=await read()
    const p=s.loose.filter(q=>q.id!==0).sort((a,b)=>b.y-a.y)[0]
    await go(p.x,p.z-1.45)
    await aim(p.x,p.z,p.y)
    await click(400)
    await check(s=>s.stack.length===i+1,'stack '+(i+1))
    await pace('stack '+(i+1),.85-i*.1)
  }
  await quarterTurns('stack')
  await look(-.95,.38)
  await snap('stack')
  const bench=(await read()).block
  await go(bench.x,bench.z-1.8)
  await aim(bench.x,bench.z,.5)
  await click(450)
  await check(s=>s.stack.length===3&&s.block.load!==null,'slab on bench')
  await tool(2)
  await tick(500)
  await tool(4)
  await tick(100)
  await aim(bench.x,bench.z,.64)
  await input('down')
  await tick(260)
  await input('up')
  await check(s=>!!s.block.crack,'cross crack')
  await tick(270)
  await aim(bench.x,bench.z,.81)
  await snap('across')
  await input('down')
  await tick(260)
  await input('up')
  await check(s=>s.block.load===null&&s.loose.length===n+2,'cross part')
  await tick(400)
  await snap('halves')
}
