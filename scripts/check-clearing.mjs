import assert from 'node:assert/strict'
import {tuning as t} from '../src/tuning.ts'

export async function clearPlants({go,check,read,aim,tool,input,click,tick,snap,quarterTurns}){
  await go(-2.7,4.8)
  await aim(0,6)
  await click()
  await check(s=>s.nodes.length===2,'survey')
  await tool(1)
  await quarterTurns('billhook')
  let leaf=false,notch=false
  for(const [i,name] of [[56,'grass'],[52,'lentisk'],[6,'rockrose']]){
    const a=(await read()).obstacles[i]
    await go(a.x,a.z-2.15)
    if(name==='lentisk'){
      // Look along the top of the leafy silhouette for a leaf-only pass.
      for(const y of [1.46,1.41,1.36,1.31,1.26]) {
        for(const dx of [0,.19,-.19,.38,-.38,.56,-.56]){
          const s=await aim(a.x+dx,a.z,y)
          if(s.target?.kind!=='clump'||s.target.index!==i||s.plan.hits.length)continue
          assert.deepEqual(s.cues,['guide'])
          assert.deepEqual(s.moved.sort(),s.expected.sort())
          await snap('guide-a')
          await tick(235)
          await snap('guide-b')
          await snap('leaves-before')
          await input('down')
          await tick(248)
          await input('up')
          const miss=await read()
          await tick(36)
          const shake=await read()
          assert.ok(shake.moved.length&&shake.moved.every(key=>key<0),'leaves alone shake')
          await snap('leaves-miss')
          await tick(480)
          assert.deepEqual(miss.obstacles[i],a)
          assert.equal(miss.brush.length,s.brush.length)
          if(miss.leaves){leaf=true;console.log('leaves',dx,y,miss.leaves);break}
        }
        if(leaf)break
      }
      await tick(800)
      // Check a grazing aim on the leafy silhouette as well.
      let assisted=false
      for(const y of [1.29,1.21,1.13,1.05,.97,.89,.81,.73]){
        for(const dx of [.36,-.36,.58,-.58,0,.17,-.17]){
          const probe=await aim(a.x+dx,a.z,y)
          if(!probe.plan?.shifted||!probe.plan.hits.some(h=>h.index===i&&h.sever))continue
          assert.ok(probe.plan.hits.every(h=>h.index===i))
          assert.deepEqual(probe.moved.sort(),probe.expected.sort())
          await snap('assisted')
          await snap('full-a')
          await tick(340)
          await snap('full-b')
          console.log('assisted aim',dx,y)
          assisted=true
          break
        }
        if(assisted)break
      }
      assert.ok(assisted,'stir on assisted aim')
      // Cut into the crown before taking the trunk. Look for pale
      // stubs above fork height and the same leafy section on the ground.
      let high
      search: for(const h of [.62,.56,.72,.79])for(const dx of [-.18,.18,-.32,.32,0]){
        const p=await aim(a.x+dx,a.z,h)
        if(p.cues.some(c=>c!=='guide')&&p.point.y>.57&&p.point.y<.85){
          high=p
          break search
        }
      }
      assert.ok(high,'cut through branches above the fork')
      console.log('branch',high.point,high.cues)
      await snap('branches-before')
      const before=high.brush.length
      await click(180)
      await tick(490)
      if((await read()).brush.length===before){
        await click(180)
        await tick(490)
      }
      const trimmed=await read()
      assert.ok(trimmed.brush.length>before&&trimmed.obstacles[i].cuts)
      await snap('branches-after')
      await aim(a.x+.19,a.z,.72)
      await snap('fresh-ends')
    }
    // Hold on the lower centre of the silhouette. Re-read the unaltered
    // pointer ray at every recovery, without selecting a branch or fork.
    let s=await aim(a.x,a.z,.10)
    assert.ok(s.plan.hits.some(h=>h.index===i&&h.sever===(name!=='lentisk')),name+' first contact')
    await tick(130)
    const shown=await read()
    assert.deepEqual(shown.moved.sort(),shown.expected.sort(),name+' rendered stir')
    await snap(name+'-stir-a')
    await tick(216)
    const next=await read()
    assert.deepEqual(next.moved.sort(),next.expected.sort(),name+' rendered stir')
    await snap(name+'-stir-b')
    let blows=0
    await input('down')
    while(blows<8){
      const {hits,centre,angle}=s.plan
      const before=s.brush.length
      const edge=async(ms,across)=>{
        await tick(ms)
        const frame=await read()
        frame.edge.forEach(([x,y,z],j)=>{
          const d=(j?1:-1)*t.bladeDepth
          const u=x-centre.x-across*Math.cos(angle)-d*Math.sin(angle)
          const v=z-centre.z+across*Math.sin(angle)-d*Math.cos(angle)
          const error=Math.hypot(u,y-centre.y,v)
          assert.ok(error<.005,'blade edge '+name+' '+across+' '+error)
        })
        return frame
      }
      await edge(t.hookContactMs-t.hookSweepMs/2,t.sliceRadius)
      const done=await edge(t.hookSweepMs/2,0)
      await edge(t.hookSweepMs/2,-t.sliceRadius)
      assert.equal(done.brush.length-before,hits.filter(h=>h.sever).length,'preview')
      if(hits.some(h=>h.index===i)&&name!=='grass')assert.ok(done.chips)
      blows++
      console.log(name,blows,'contacts',hits.length,'fell',done.brush.length-before,'shift',s.plan.shifted)
      if(blows===1)await snap(name+'-hit')
      if(!done.obstacles[i].cuts)break
      await tick(t.hookMs-t.hookContactMs-t.hookSweepMs/2)
      s=await read()
      if(done.obstacles[i].limbs.some(l=>l.nick!==undefined)){
        notch=true
        if(name==='lentisk'){
          assert.ok(s.expected.length>1,'whole tree will fall')
          assert.deepEqual(s.moved.sort(),s.expected.sort(),'whole tree stirs')
        }
        await snap('notch-'+done.obstacles[i].cuts)
      }
    }
    await input('up')
    await tick(700)
    await snap(name+'-finished')
    await check(s=>!s.obstacles[i].cuts,name+' cleared')
  }
  assert.ok(leaf&&notch,'leaf-only and notch')
  await tool(4)
  await tick(500)
}
