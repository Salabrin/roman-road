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
    await click(t.gatherMs*t.armCapacity)
    const got=await check(p=>p.arm>0,'gather')
    if(!n)await pace('brush',1-(1-t.fullArmSpeed)*got.bulk/t.armCapacity)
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
  const {b}=down
  let block=down.block
  async function faceRail(){
    await go(block.x,block.z-1.62)
    const s=await aim(block.x-.66,block.z-.16,t.blockHeight)
    assert.equal(s.target?.kind,'block','timber')
  }
  await faceRail()
  await click(360)
  await check(s=>s.block.carried,'lift cradle')
  await pace('cradle',.4)
  await quarterTurns('cradle')
  await go(4.42,2.1)
  await aim(4.42,3.84)
  await snap('carrying-cradle')
  await click(480)
  block=(await check(s=>!s.block.carried&&Math.abs(s.block.x-4.42)<.03,'set cradle')).block
  await pace('empty',1)
  await faceRail()
  await aim(block.x,block.z,.26)
  await snap('cradle')
  async function mine(){
    const id=(await read()).b.nextStone
    await tool(5)
    await go(b.x-2.32,b.z)
    await aim(b.x,b.z,.85)
    await input('down')
    for(let i=0;i<6;i++){await tick(280);await tick(225)}
    await input('up')
    await tick(2300)
    await tool(4)
    const rock=(await read()).loose.find(a=>a.id===id)
    assert.ok(rock,'mined')
    return rock
  }
  async function lift(id,side=-1){
    await tick(1800)
    let p=(await read()).loose.find(a=>a.id===id)
    assert.ok(p,'missing '+id)
    await go(p.x,p.z+side*1.14)
    p=(await read()).loose.find(a=>a.id===id)
    let found=false
    for(const dx of [0,-.1,.1,-.17,.17]){
      const hit=await aim(p.x+dx,p.z,p.y)
      if(hit.target?.kind==='loose'&&hit.target.index===id){found=true;break}
      console.log('miss',id,dx,hit.target,p.x,p.y,p.z,hit.point)
    }
    assert.ok(found,'aim at '+id)
    await click(370)
    await check(s=>s.held===id,'lift '+id)
  }
  async function offload(x,z){
    await go(x,z)
    await tool(2)
    await tick(800)
    await tool(4)
    await tick(420)
  }
  function impact(s){
    assert.ok(s.cap&&s.miss<.005,'hammer to wedge '+s.miss)
  }
  async function split(rock,label){
    const n=Math.round(rock.height/t.bedRise)
    console.log(label,n)
    if(label!=='dug')assert.equal(n,label==='six'?6:4)
    await lift(rock.id)
    if(n===6){
      await pace('quarry',.5)
      await quarterTurns('quarry')
    }
    await faceRail()
    await click(146)
    await snap(label+'-loading')
    await tick(320)
    const before=await check(s=>s.block.load===rock.id&&!s.block.crack&&!s.cap,label+' loaded')
    const first=before.block.next
    const anchor=before.anchorPose
    assert.ok(anchor)
    await aim(block.x+.75-n*.1,block.z,.74)
    await snap(label+'-whole')
    await input('down')
    for(let k=0;k<2*(n-1);k++){
      if(k===0){await tick(139);await snap(label+'-seat');await tick(116)}
      else await tick(255)
      const s=await read()
      impact(s)
      assert.equal(!!s.block.crack,k%2===0,'crack '+k)
      if(s.block.load!==null)assert.deepEqual(s.anchorPose,anchor,'fixed heel')
      assert.equal(s.loose.length-before.loose.length,Math.floor((k+1)/2)+Number(k===2*n-3))
      if(k===0)await snap(label+'-hit')
      if(k===1){
        await tick(64)
        const driven=await read()
        assert.ok(driven.cap<s.cap-.04,'drive wedge')
        await snap(label+'-drive')
        await tick(66)
        await snap(label+'-part')
        await tick(15)
      }else await tick(145)
      if(k===0){
        await input('up')
        await tick(245)
        await snap(label+'-crack')
        await input('down')
        continue
      }
      if(k===1){
        await snap(label+'-tip')
        await input('up')
        await tick(1600)
        await aim(block.x+.38,block.z,.55)
        await snap(label+'-one')
        if(n>2){
          await aim(block.x+.75-n*.1-.1,block.z,.75)
          await input('down')
        }
      }else await tick(65)
    }
    await input('up')
    await tick(4800)
    const done=await check(s=>s.block.load===null&&s.block.next===first+n,label+' complete')
    const pieces=done.loose.filter(s=>s.id>=first)
    console.log('row',pieces.map(s=>[s.id,s.x,s.y,s.z,s.sleeping]))
    assert.ok(pieces.every(s=>s.sleeping))
    assert.ok(pieces[0].x>block.x+t.railLength/2)
    await go(block.x+.8,block.z-1.58)
    await aim(block.x+.24,block.z,.48)
    await snap(label+'-row')
    const last=pieces.at(-1)
    if(n===6){
      const find=down.loose.find(s=>s.id===0)
      await lift(find.id)
      await faceRail()
      await click(120)
      await check(s=>s.held===0&&s.block.load===null,'blocked reload')
      await snap('obstruction')
      await offload(3.55,.16)
    }
    // Take the upper pieces first, leaving the heel until the very end.
    for(const [i,s] of [...pieces.slice(0,-1).reverse(),last].entries()){
      if(s.id===last.id){
        await go(last.x-.65,last.z-1.05)
        await aim(last.x,last.z,last.y)
        await snap(label+'-last')
      }
      await lift(s.id)
      if(i<4&&n===6)await pace('stack '+(i+1),.85-.1*i)
      if(i===3&&n===6){
        await quarterTurns('stack')
        await snap('stack')
        await offload(7.3,-1.5)
      }
    }
    // Four from the six are already set aside at the stack limit.
    await check(s=>s.stack.length===(n===6?2:n)&&
      s.loose.filter(a=>a.id>=first).every(a=>Math.hypot(a.x-block.x,a.z-block.z)>2),label+' all lifted')
    if(n!==6){
      await offload(n===4?8.45:9.5,-1.55)
      return
    }
    await faceRail()
    await input('key','KeyQ')
    await input('key','KeyQ')
    await input('key','KeyE')
    await check(s=>Math.abs(s.angle-t.turn)<.0001,'turn slab')
    await click(440)
    const loaded=await check(s=>s.block.load===last.id&&s.stack.length===1,'across load')
    await offload(6.6,-2.65)
    await go(block.x-.51,block.z+1.35)
    await aim(block.x-.51,block.z+.22,.6)
    await snap('across-whole')
    await input('down')
    await tick(267)
    await input('up')
    impact(await check(s=>!!s.block.crack,'across crack'))
    await tick(280)
    await snap('across-crack')
    await input('down')
    await tick(268)
    await input('up')
    impact(await read())
    await tick(42)
    await snap('across-drive')
    await tick(1658)
    const half=loaded.block.next
    const cut=await check(s=>s.block.load===null&&s.block.next===half+2,'across part')
    const halves=cut.loose.filter(a=>a.id>=half)
    assert.ok(halves.some(a=>a.y>.23)&&halves.some(a=>a.y<.15))
    await snap('across-down')
    for(const a of halves.sort((a,b)=>a.z-b.z))await lift(a.id,1)
    await offload(5,-2.65)
  }
  await split(await mine(),'six')
  const extra=await mine()
  await lift(extra.id)
  await offload(10,.5)
  await split(await mine(),'four')
  await split((await read()).loose.find(s=>s.id===0),'dug')
}
