import assert from 'node:assert/strict'
import {tuning as t} from '../src/tuning.ts'

export async function checkBrush({go,check,read,aim,tool,input,click,tick,snap,quarterTurns,look}){
  await go(-2.55,5.2)
  await aim(0,6)
  await click()
  await tool(1)
  const plants=(await read()).obstacles
  const blow=async()=>{
    await click(t.hookContactMs+10)
    await tick(525)
  }
  async function fell(i,style){
    const a=plants[i]
    await tool(1)
    let count=0
    if(style==='middle'){
      await go(a.x,a.z-3.05)
      let guide=false
      seek: for(const h of [1.41,1.46,1.36,1.31])for(const d of [-.19,0,.2,.4,-.4]){
        const p=await aim(a.x+d,a.z,h)
        if(p.cues.includes('guide')&&p.target.index===i){
          assert.deepEqual(p.moved,p.expected)
          assert.equal(p.expected.length,1)
          await snap('trunk-guide')
          await tick(270)
          await snap('trunk-guide-b')
          guide=true
          break seek
        }
      }
      assert.ok(guide)
      await go(-4.25,-.45)
    }
    const heights=style==='top'?[1.14,.89,.68,.46]:style==='middle'?[.46]:[]
    for(const y of heights){
      for(const dx of [0,-.16,.16,-.3,.3,.45,-.45]){
        const p=await aim(a.x+dx,a.z,y)
        if(!p.plan?.hits.some(h=>h.index===i&&h.sever)||p.point.y<.36)continue
        console.log('high',i,y,p.point.y,p.cues)
        await blow()
        count++
        break
      }
    }
    for(let n=0;n<5&&(await read()).obstacles[i].cuts;n++){
      const p=await aim(a.x,a.z,0)
      console.log('low',i,p.point,p.cues)
      assert.ok(p.plan?.hits.some(h=>h.index===i))
      if(style==='base'&&n===0)await snap('bare-trunk')
      await blow()
      count++
    }
    const p=await read()
    assert.equal(p.obstacles[i].cuts,0)
    console.log('felled',i,style,count,p.brush.filter(b=>b.origin?.x===a.x).map(b=>[b.id,b.fall!==undefined]))
    await tool(4)
    await tick(150)
  }
  async function findPiece(predicate){
    const s=await read()
    const pieces=s.brush.filter(predicate)
    for(const a of pieces){
      const tips=a.tips.sort((u,v)=>a.fall===undefined?v.y-u.y:
        Math.hypot(u.x-a.x,u.z-a.z)-Math.hypot(v.x-a.x,v.z-a.z))
      for(const q of tips.slice(0,8)){
        const p=await aim(q.x,q.z,q.y)
        if(p.target?.kind==='brush'&&p.inReach&&pieces.some(b=>p.target.index===b.id))return p
      }
    }
    throw Error('no piece visible '+JSON.stringify([s.x,s.z,pieces.map(p=>[p.id,p.x,p.z])]))
  }
  const rose=b=>b.kind===t.plants[1].size&&b.x<3
  const carry=async(n)=>{
    await input('down')
    for(let i=1;i<n;i++)await tick(t.gatherMs)
    await input('up')
    await tick(310)
    const p=await read()
    assert.deepEqual(p.carried,p.armIds.map(id=>'brush'+id))
    console.log('held',p.armIds,p.bulk,p.factor)
    return p
  }
  await go(2.25,1.25)
  await fell(0,'rose')
  await fell(2,'rose')
  await go(2.7,1.5)
  let p=await findPiece(rose)
  assert.equal(p.fits.length,8)
  const first=await carry(4)
  assert.equal(first.bulk,4)
  assert.deepEqual(first.armIds,p.fits.slice(0,4))
  await snap('half-arm')
  for(let n=0;n<3;n++){
    for(let k=0;k<4&&(await read()).bulk<8;k++){
      await findPiece(rose)
      await carry(9)
    }
    p=await check(p=>p.bulk===8&&p.factor===.85,'full')
    if(!n){
      await snap('full-arm')
      await quarterTurns('full')
      const at=await findPiece(rose)
      assert.equal(at.fits.length,0)
      await snap('before-refused')
      await click(65)
      await snap('refused')
      const {brushX}=await read()
      assert.equal(Object.keys(at.brushX).filter(k=>Math.abs(brushX[k]-at.brushX[k])>.005).length,1)
      assert.deepEqual((await read()).armIds,p.armIds)
      await tick(300)
    }
    await aim(p.x+6,p.z-2.4)
    await click(146)
    if(n===1)await snap('separate')
    await tick(365)
    await check(p=>!p.arm,'thrown')
  }
  p=await read()
  console.log('heap',p.brush.length,Math.max(...p.brush.map(b=>b.lift??0)))
  assert.equal(p.brush.filter(b=>b.lift!==undefined).length,24)
  await aim(p.x+2.65,p.z-1.06,.2)
  await snap('heap')
  const a=plants[52]
  for(const [side,dx,dz] of [['east',2,0],['north',0,2],['west',-2,0],['south',0,-2]]){
    await go(a.x+dx,a.z+dz)
    const view=await aim(a.x,a.z,.12)
    console.log('trunk',side,view.target?.kind,view.target?.index,view.point?.y)
    await snap('trunk-'+side)
    assert.ok(view.target?.kind==='clump'&&view.target.index===52&&view.point.y<.36)
  }
  await go(-4.25,-.45)
  await fell(52,'middle')
  const branch=b=>b.origin?.x===plants[52].x&&b.x> -6&&b.fall===undefined
  for(let n=0;n<6&&(await read()).brush.some(branch);n++){
    await findPiece(branch)
    const p=await carry(4)
    assert.ok(p.bulk===4||p.bulk===8)
    if(!n)await snap('branches')
    await aim(p.x-6,p.z)
    await click(480)
  }
  await go(6.5,-1)
  await fell(70,'top')
  await go(-.4,3.6)
  await fell(1,'base')
  await go(3.50,4.65)
  const tree=b=>b.origin?.x===plants[1].x&&b.fall!==undefined
  p=await findPiece(tree)
  await input('down')
  await tick(250)
  await check(s=>s.dragging&&s.factor===.6&&!s.arm,'dragging')
  await snap('grip')
  await quarterTurns('drag')
  async function move(x,z){
    const p=await read()
    const angle=Math.atan2(x-p.x,z-p.z)
    await look(angle,.35)
    await input('walk','KeyW',Math.round(1000*Math.hypot(x-p.x,z-p.z)/t.speed/.6))
    const s=await read(),a=s.brush.find(tree)
    console.log('drag',x,z,'feet',s.x,s.z,'trunk',a.x,a.z,a.angle)
    await aim(a.x,a.z,.36)
    await snap('drag-'+x+'-'+z)
    return Math.hypot(s.x-x,s.z-z)
  }
  for(const [x,z] of [[3.5,9.4],[6,10.3],[8.25,10.3],[8.25,8.15],[6.1,8.15],[6.1,6.3],[6,5.15]])assert.ok(await move(x,z)<.35)
  assert.ok(await move(6.1,3.6)>.4,'snag')
  const end=(await read()).brush.find(tree)
  await input('up')
  await tick(200)
  await check(s=>!s.dragging&&s.factor===1,'released')
  assert.deepEqual((await read()).brush.find(tree).x,end.x)
}
