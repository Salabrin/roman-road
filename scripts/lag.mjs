// Opt-in production build with timers. No virtual clock or inputs through game state.
import {build,preview} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {tuning as t} from '../src/tuning.ts'

const root='artifacts/stage2/',outDir=root+'lag'
await build({logLevel:'error',build:{outDir,emptyOutDir:false},plugins:[{
  name:'cost',enforce:'pre',transform(s,id){
    function time(name){
      const at=s.indexOf('function '+name+'(')
      if(at<0)return
      const open=s.indexOf('{',s.indexOf(')',at))
      let n=1,i=open
      while(n){i++;if(s[i]==='{')n++;if(s[i]==='}')n--}
      s=s.slice(0,open+1)+'const stamp=performance.now();try{'+s.slice(open+1,i)+'}finally{window.cost.'+name+'=(window.cost.'+name+'||0)+performance.now()-stamp}'+s.slice(i)
    }
    if(id.endsWith('/rules/joints.ts'))for(const n of ['prepareLift','openings','progress','rebuild','settleFee'])time(n)
    if(id.endsWith('/rules/paving.ts'))time('fit')
    if(id.endsWith('/src/main.ts')){
      for(const n of ['work','aim','refresh'])time(n)
      s=s.replace('const road = start(seed)',`import {fifty} from '../scripts/fifty.ts'
        const road=start(seed)
        fifty(road)
        camera.position.set(0,t.eye,.45)
        window.stats=()=>({n:road.paving.length,id:road.held,coins:road.line.coins})`)
        .replace('engine.runRenderLoop(() => {','engine.runRenderLoop(() => {const startFrame=performance.now()')
        .replace('  updateSurface()','  const surfaceAt=performance.now(); updateSurface();window.cost.surface=performance.now()-surfaceAt')
        .replace('  scene.render()\n  camera.rotation.x=pitch','  const renderAt=performance.now();scene.render();window.cost.render=performance.now()-renderAt;\n  camera.rotation.x=pitch')
        .replace('  drawSand(now)','  const sandAt=performance.now(); drawSand(now);window.cost.sand=performance.now()-sandAt')
        .replace('  camera.rotation.x=pitch','  window.done(startFrame);camera.rotation.x=pitch')
    }
    return s
  }
}]})
const server=await preview({build:{outDir},preview:{host:'127.0.0.1',open:false},logLevel:'error'})
const browser=await chromium.launch({channel:'chrome'})
try{
  for(const width of [1280,1024]){
    const height=width===1280?720:768
    const page=await browser.newPage({viewport:{width,height}})
    page.on('pageerror',e=>console.error(e))
    await page.addInitScript(()=>{
      let last=0
      window.samples=[]
      window.cost={}
      addEventListener('pointerdown',()=>{window.cost={clicked:performance.now()}},true)
      window.done=start=>{
        const end=performance.now(),c=window.cost
        window.samples.push({...c,frame:end-start,interval:end-last,cpu:end-start+(c.work||0)})
        window.cost={}
        last=end
      }
    })
    await page.goto(server.resolvedUrls.local[0])
    await page.waitForFunction(()=>window.samples.length>15)
    await page.mouse.click(width/2,height/2)
    await page.waitForFunction(()=>!!document.pointerLockElement)
    await page.keyboard.press('Digit4')
    await page.mouse.move(width/2,height/2+Math.round((Math.atan2(t.eye+.2,1.942)-.31)/t.sensitivity))
    await page.waitForTimeout(750)
    await page.screenshot({path:root+'fifty-'+width+'.png'})
    await page.evaluate(()=>window.samples=[])
    for(let i=0;i<16;i++){
      await page.mouse.down();await page.mouse.up()
      await page.waitForTimeout(500)
      const state=await page.evaluate(()=>window.stats())
      assert.equal(state.n,i%2?50:49,JSON.stringify(state))
      assert.equal(state.id,i%2?null:2024)
    }
    const samples=await page.evaluate(()=>window.samples)
    await writeFile(root+process.argv[2]+width+'.json',JSON.stringify(samples))
    const prep=samples.filter(s=>s.prepareLift)
    console.log('preparation frames',prep.length,Math.max(...prep.map(s=>s.interval)))
    const clicks=samples.filter(s=>s.clicked)
    assert.equal(clicks.length,16)
    const next=clicks.map(s=>samples[samples.indexOf(s)+1]);console.log('following frame max',Math.max(...next.map(s=>s.interval)))
    const cost={}
    for(const key of ['work','refresh','fit','rebuild','openings','progress','settleFee','surface','render','sand','frame','cpu','interval']){
      const a=clicks.map(s=>s[key]||0).sort((a,b)=>a-b)
      cost[key]=[a[7],a[15]].map(x=>+x.toFixed(2))
    }
    const idle=samples.filter(s=>!s.clicked).map(s=>s.interval).sort((a,b)=>a-b)
    console.log(width,JSON.stringify(cost),'idle interval',idle[Math.floor(idle.length/2)])
    await page.close()
  }
}finally{await browser.close();await server.close()}
