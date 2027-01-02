import assert from 'node:assert/strict'
import {tuning as t} from '../src/tuning.ts'

export async function removePlants({go,check,read,aim,tool,input,click,tick,snap,quarterTurns}){
  await go(-2.65,8.45)
  await aim(0,9.5)
  await click()
  await check(s=>s.nodes.length===2,'survey')
  const x=-1.45,z=1.3
  await tool(2)
  await go(x,-.5)
  for(const dx of [-.29,.29])for(const dz of [-.26,.26])for(let k=0;k<2;k++){
    await aim(x+dx,z+dz,k?-.2:0)
    await click(200)
    await tick(210)
  }
  await tool(3)
  for(const name of ['once','twice']){
    const p=await aim(x,z,-t.firmDepth)
    await input('down')
    await tick(Math.round((p.green+.1)*t.meterMs))
    await input('up')
    await tick(145)
    await tick(720)
    const q=await aim(x,z,-t.firmDepth)
    console.log(name,p.green,q.point,q.print)
    await snap('packed-'+name)
    assert.ok(q.print.ring<.16)
    assert.equal(q.print.firm,1)
  }
  for(const [i,name] of [[0,'rockrose'],[1,'lentisk'],[11,'grass']]){
    const a=(await read()).obstacles[i]
    const tree=name==='lentisk'
    await go(i===0?a.x:a.x+1.8,i===0?a.z-1.8:a.z)
    await tool(1)
    const before=await aim(a.x,a.z,0)
    console.log(name,before.x,before.z,before.point,before.plan)
    assert.ok(before.plan?.hits.some(h=>h.index===i),'contact '+name)
    await input('down')
    await tick(t.hookContactMs+20)
    if(tree){
      const nick=await read()
      assert.equal(nick.obstacles[i].cuts,a.cuts)
      await tick(t.hookMs-t.hookContactMs-20)
      await tick(t.hookContactMs+20)
    }
    await input('up')
    await tick(750)
    const cut=await check(s=>!s.obstacles[i].cuts,name+' cut')
    const pieces=cut.brush.filter(b=>b.origin?.x===a.x)
    assert.equal(pieces.length,tree?1:a.cuts)
    await tool(4)
    if(tree){
      await aim(a.x-.65,a.z,.48)
      await snap('whole-tree')
    }
    let found=false
    for(const q of pieces[0].tips.sort((a,b)=>b.y-a.y)){
      const p=await aim(q.x,q.z,q.y)
      if(p.target?.kind==='brush'&&p.inReach){found=true;break}
    }
    assert.ok(found,'reachable brush')
    await click(390)
    await check(s=>s.arm===pieces.length,name+' gathered')
    if(tree){
      await snap('carried-tree')
      await quarterTurns('lentisk')
    }
    async function discard(){
      const p=await read()
      await aim(p.x+4,p.z)
      await click(420)
      await check(s=>!s.arm,name+' thrown')
    }
    await discard()
    if(tree||a.size===t.plants[0].size){
      await tool(2)
      await aim(a.x,a.z,0)
      await click(220)
      await tick(360)
      const q=await read()
      console.log('dug',name,q.point,q.print,q.stumps)
      if(tree){
        assert.ok(q.stumps[0]?.pried&&q.stumps[0].pull)
        await tool(4)
        await aim(a.x,a.z,.14)
        await snap('pried')
        await click(360)
        await check(s=>!s.stumps.length&&s.arm===1,'pulled')
        await discard()
      }else assert.ok(q.print.depth>0)
    }
    await aim(a.x,a.z,0)
    await check(s=>{
      const b=s.obstacles[i]
      return !b.cuts&&!b.crown&&!b.stump&&!s.brush.some(q=>Math.hypot(q.x-a.x,q.z-a.z)<t.brushRadius)
    },name+' clear')
    await snap('clear-'+name)
  }
  await tool(4)
}
