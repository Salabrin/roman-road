import {words} from '../src/words.ts'
import assert from 'node:assert/strict'
import {tuning as t} from '../src/tuning.ts'

export async function removePlants({page,go,check,read,aim,tool,input,click,tick,snap,quarterTurns}){
  const text=async selector=>page.locator(selector).innerText()
  const teaching=async line=>{
    assert.ok(await page.locator('#teach').isVisible())
    assert.equal(await text('#teach'),line)
  }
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
    await go(a.x+1.8,a.z)
    await tool(1)
    const before=await aim(a.x,a.z,0)
    console.log(name,before.x,before.z,before.point,before.plan)
    assert.ok(before.plan?.hits.some(h=>h.index===i),'contact '+name)
    if(i===0)await teaching(words.teachCut)
    await tick(230)
    const cue=await read()
    assert.deepEqual(cue.moved.sort(),cue.expected.sort())
    assert.ok(cue.moved.length)
    assert.ok(cue.cues.every(c=>c===(tree?'notch':'cut')))
    if(name==='grass')assert.ok(!await page.locator('#teach').isVisible())
    await snap('aim-'+name)
    await input('down')
    await tick(t.hookContactMs+20)
    if(tree){
      const nick=await read()
      assert.equal(nick.obstacles[i].cuts,a.cuts)
      await tick(t.hookMs-t.hookContactMs-20)
      assert.deepEqual((await read()).cues,['cut'])
      await tick(t.hookContactMs+20)
    }
    await input('up')
    await tick(750)
    const cut=await check(s=>!s.obstacles[i].cuts,name+' cut')
    const pieces=cut.brush.filter(b=>b.origin?.x===a.x)
    assert.equal(pieces.length,tree?1:a.cuts)
    if(tree)await teaching(words.teachFell)
    await tool(4)
    if(tree){
      await go(.10,1.85)
      await aim(a.x-.65,a.z,.48)
      await snap('whole-tree')
    }
    async function locate(){
      for(const h of tree?[.48,.6,.25,.12]:[.1,.04,.2]){
        for(const d of [.65,.42,.9,1.1,.26]){
          await aim(a.x-d,a.z,h)
          if(await text('#hint')===(tree?words.dragTree:words.gather))return
        }
      }
      throw Error('brush not found')
    }
    async function discard(){
      const p=await read()
      await aim(p.x+4,p.z)
      await click(420)
      await check(s=>!s.arm,name+' thrown')
    }
    if(tree){
      await locate()
      await input('down')
      await quarterTurns('lentisk')
      await input('walk','KeyS',1300)
      await input('up')
      await tick(400)
      await check(s=>s.brush.find(b=>b.id===pieces[0].id).z<a.z-1,'tree dragged')
      await go(a.x+1.8,a.z)
    }else{
      for(let left=pieces.length;left>0;){
        await locate()
        const resting=await read()
        await snap('gather-'+name+'-a')
        await tick(265)
        const raised=await read()
        for(const id of resting.fits)assert.ok(Math.abs(raised.brushPose[id]-resting.brushPose[id])>.00001)
        await snap('gather-'+name+'-b')
        await input('down')
        for(let j=1;j<resting.fits.length;j++)await tick(t.gatherMs)
        await input('up')
        await tick(300)
        const load=await check(s=>s.arm>0&&s.arm===resting.fits.length,name+' gathered')
        left-=load.arm
        await discard()
      }
    }
    if(tree||a.size===t.plants[0].size){
      await tool(2)
      await aim(a.x,a.z,0)
      if(tree){
        assert.ok((await read()).ring>0)
        await snap('dig-ring')
      }
      await click(220)
      await tick(360)
      const q=await read()
      console.log('dug',name,q.point,q.print,q.stumps)
      if(tree){
        assert.ok(q.stumps[0]?.pried&&q.stumps[0].pull)
        await teaching(words.teachRoots)
        await tool(4)
        await aim(a.x,a.z,.14)
        const ready=await read()
        await tick(185)
        assert.notEqual((await read()).rocking,ready.rocking)
        assert.equal(await text('#hint'),words.pull)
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
  await tick(80)
}
