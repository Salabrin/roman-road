import { sweep } from './player.ts'
import { build } from 'vite'
import { execFileSync } from 'node:child_process'
import { words } from '../src/words.ts'
import { tuning } from '../src/tuning.ts'
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { extname } from 'node:path'
import assert from 'node:assert/strict'

// The observer build is opt-in. Its only additions are a read-only
// snapshot for routing mouse/keyboard input and order-driven end scenes.
const root = 'artifacts/fix15/'
const plain = process.argv.includes('--static')
const width = Number(process.env.WIDTH || 1280)
const height = width === 1024 ? 768 : width === 1920 ? 1080 : 720
const output = root + 'observed' + width
if (!plain) await build({
  logLevel: 'warn',
  build: { outDir: output, emptyOutDir: false },
  plugins: [{
    name: 'observe', enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/src/main.ts')) return
      return code.replace('  for(const p of puffs)', '  window.lastPuffs=puffs;for(const p of puffs)').replace('  feedback.restore()', '  const startFrame=performance.now();feedback.restore()')
        .replace('  scene.render()', `
          scene.render()
          if(location.hash.includes('speed')) (window.stats??=[]).push([document.timeline.currentTime,performance.now()-startFrame,road.biteSeed,road.bed.active.size])
        `).replace('landscape(material)', `
        import { observe, prepare } from '../scripts/scenes.ts'
        prepare(road,camera)
        landscape(material)
      `) + `\nobserve(road,camera,scene,aim)
        window.glancing=()=>!!stroke?.glance
        if(location.hash==='#ground' || location.hash.startsWith('#patch-')) window.inspectSoil=(x,z,pitch,dist,clods,close)=>{
          if(close) camera.fov=0.62
          else camera.fov=1.24
          camera.position.set(x,t.eye,z-dist)
          camera.rotation.set(pitch,dist<0 ? Math.PI : 0,0)
          if(clods) effects.scatter(performance.now()-820,{x,z},road.biteSeed)
        }`
    },
  }],
})
const server = createServer(async (req, res) => {
  if (req.url === '/') {
    res.setHeader('Content-Type', 'text/html')
    res.end('<style>*{margin:0;border:0}</style><link rel="icon" href="data:,"><iframe width="100%" height="100%" sandbox="allow-scripts" src="/stage/index.html"></iframe>')
    return
  }
  try {
    assert(/^\/stage\/[\w./-]+$/.test(req.url) && !req.url.includes('..'))
    const file = await readFile((plain ? 'dist/' : output + '/') + req.url.slice(7))
    res.setHeader('Content-Type', { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[extname(req.url)])
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.end(file)
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const host = 'http://127.0.0.1:' + server.address().port
const errors = []
const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
try {
  const speed = process.argv.includes('--speed')
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('console', item => {
    console.log(item.type(), item.text())
    if (['error', 'warning'].includes(item.type())) errors.push(item.text())
  })
  page.on('pageerror', e => { console.log(e.stack); errors.push(e.message) })
  page.on('request', req => {
    if (!req.url().startsWith(host + '/') || /\.(?:wasm|wav|mp3|ogg|flac|m4a)(?:[?#]|$)/i.test(req.url())) errors.push(req.url())
  })
  page.on('response', res => {
    if (/application\/wasm/i.test(res.headers()['content-type'])) errors.push(res.url())
  })
  page.setDefaultTimeout(5000)
  page.setDefaultNavigationTimeout(90000)
  const wait = ms => page.waitForTimeout(ms)
  const folder = root + (plain ? 'static/' : 'screens/')
  await mkdir(folder, { recursive: true })
  const shot = name => page.screenshot({ path: folder + name + '-' + width + '.png' })
  const mouse = page.mouse
  const keyboard = page.keyboard
  const key = code => keyboard.press(code)
  const advance = ms => page.clock.fastForward(ms)
  const file = root + 'inputs-' + width + '.json'
  const tape = []
  async function input(command, ...args) {
    tape.push([command,...args])
    if (command === 'advance') await advance(args[0])
    else if (command === 'shot') await shot(args[0])
    else if (command === 'key') await key(args[0])
    else if (command === 'walk') {
      await keyboard.down(args[0])
      const n = Math.ceil(args[1]/95)
      for(let i=0;i<n;i++) await advance(Math.floor(args[1]*(i+1)/n)-Math.floor(args[1]*i/n))
      await keyboard.up(args[0])
    } else await mouse[command](...args)
  }
  const tick = n => input('advance',n)
  const tool = n => input('key','Digit'+n)
  const snap = name => input('shot',name)
  const read = () => page.evaluate(()=>window.readGame())
  async function look(yaw,pitch) {
    await input('move',width/2+Math.round(yaw/tuning.sensitivity),height/2+Math.round((pitch-0.31)/tuning.sensitivity))
    await tick(32)
    await tick(24)
  }
  async function walk(dx,dz) {
    const ms = Math.round(Math.abs(dx||dz)*1000/tuning.speed)
    if(ms>=18) await input('walk',dx ? dx>0?'KeyD':'KeyA' : dz>0?'KeyW':'KeyS',ms)
  }
  async function stand(x,z) {
    await look(0,0.9)
    let p = await read()
    if(Math.abs(p.x)>2.85 && Math.abs(p.z-z)>0.1) {
      await walk(-p.x,0)
      p=await read()
    }
    await walk(0,z-p.z)
    await walk(x-p.x,0)
    if(p.count){for(let n=0;n<3;n++){p=await read();await walk(0,z-p.z);await walk(x-p.x,0)}}
    await tick(100)
    await tick(100)
  }
  async function aim(x,z,y=0) {
    const p = await read()
    await look(Math.atan2(x-p.x,z-p.z),Math.atan2(p.eye-y,Math.hypot(x-p.x,z-p.z)))
    return read()
  }
  async function focus(p,d=0.38) {
    await stand(Math.max(-4.94,Math.min(4.94,p.x)),p.z-d)
    return aim(p.x,p.z,p.y??0)
  }
  const click = async (ms=80) => {await input('down'); await input('up'); await tick(ms)}
  const act = async (n,p,ms) => {await tool(n); await focus(p); await click(ms)}
  const epoch = new Date('2026-01-01T12:00:00Z')
  await page.clock.install({time:epoch})
  await page.addInitScript(()=>{
    window.contexts = 0
    for(const name of ['AudioContext','webkitAudioContext','OfflineAudioContext']) if(window[name]){
      window[name]=new Proxy(window[name],{construct(target,args){
        window.contexts++
        console.error('Audio context created')
        return Reflect.construct(target,args)
      }})
    }
  })
  const stamp = 'Stage 1 · 16 · ' + execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim()
  async function open(scene='') {
    if(scene) await page.goto('about:blank')
    await page.goto(host+'/stage/index.html'+scene)
    await page.getByText(stamp,{exact:true}).waitFor({timeout:90000})
    await wait(350)
    if (!scene) await page.clock.pauseAt(new Date(epoch.getTime()+30000))
    await advance(50)
    await advance(50)
    if (!plain || !process.argv.includes('--smoke')) await shot('start'+scene.slice(1))
    if(poses && !scene) await series('opening')
    await mouse.click(width/2,height/2)
    await wait(70)
    assert.ok(await page.evaluate(()=>!!document.pointerLockElement))
    await advance(50)
    console.log(stamp,scene)
  }
  const shapes = [[1280,720],[1024,768],[1280,800],[900,900],[2560,1080],[1920,1080],[1280,720]]
  const poses = process.argv.includes('--poses')
  const clips = new Set()
  async function bounds(label) {
    for(const a of await page.evaluate(()=>window.bounds())) clips.add(label+' '+a.join(' '))
  }
  async function series(name) {
    for(const [w,h] of shapes) {
      await page.setViewportSize({width:w,height:h})
      await wait(45)
      await tick(name==='bite'||name==='windup'?2:20)
      await bounds(name)
      await shot(name+'-'+w+'x'+h)
    }
  }
  async function frames() {
    await look(0,0.24)
    for (const n of [1,2,3,4,5,6]) {
      await tool(n)
      await tick(150)
      await tick(150)
      await series('tool'+n)
    }
    await tool(3)
    await stand(-1.55,-0.5)
    await aim(-1.55,1)
    await input('down')
    await tick(245)
    await series('raised')
    await input('up')
    for(let i=0;i<25;i++){await tick(24);await bounds('ram')}
    await tool(2)
    await input('down')
    for(let i=0;i<6;i++){await tick(18);await bounds('dig')}
    await input('up')
    await series('dig')
    for(let i=0;i<8;i++){await tick(20);await bounds('dig')}
    await tool(1)
    const p = (await read()).plants[0]
    await focus(p)
    await click(20)
    for(let i=0;i<12;i++){await tick(20); await bounds('swing')}
    const b = (await read()).b
    await tool(5)
    await stand(b.x+2.3,b.z)
    await aim(b.x,b.z,0.5)
    await input('down')
    for(const [w,h] of shapes){
      await page.setViewportSize({width:w,height:h})
      await wait(70)
      await tick(65)
      await tick(100)
      await bounds('windup')
      await shot('windup-'+w+'x'+h)
      await tick(105)
      await bounds('bite')
      await shot('bite-'+w+'x'+h)
      await tick(220)
    }
    for(let i=0;i<24;i++){await tick(21);await bounds('pick')}
    await input('up')
    await tick(490)
    await tick(4000)
    const s = (await read()).loose.toSorted((a,b)=>b.y-a.y)[0]
    await act(4,s,400)
    assert.equal((await read()).held,s.id)
    await look(0,0.2)
    await series('held')
    await tool(6)
    await tick(1800)
    const dropped=(await read()).loose.find(a=>a.id===s.id)
    assert.equal((await focus(dropped,1.14)).target?.index,s.id)
    await input('down')
    for(let i=0;i<20;i++){await tick(21);await bounds('hammer')}
    await input('up')
    console.log('clips',JSON.stringify([...clips].slice(0,15)),clips.size)
    assert.equal(clips.size,0)
  }
  try {
    await open()
    if (process.argv.includes('--fallback')) {
      await page.goto(host)
      const frame = page.frameLocator('iframe')
      await frame.locator('canvas').hover()
      await frame.getByText(stamp).waitFor()
      await tick(50)
      await tick(50)
      assert.ok(await frame.locator('#teach').isVisible())
      await mouse.down({button:'right'})
      await mouse.move(width/2,height/2+176)
      await mouse.up({button:'right'})
      await tick(70)
      assert.ok(!(await frame.locator('#teach').isVisible()))
      await walk(0,2.21)
      await mouse.move(width/2,height/2)
      await mouse.down({button:'right'})
      await mouse.move(width/2+65,height/2)
      await mouse.up({button:'right'})
      await tick(60)
      await tick(60)
      await shot('drag')
      assert.ok(await frame.locator('#aim.active').isVisible())
      await click(320)
      assert.ok(!(await frame.locator('#aim.active').isVisible()))
    }
    else if (process.argv.includes('--free')) {
      await open('#free')
      await shot('free-placement')
      assert.equal((await read()).count,6)
    }
    else if(process.argv.includes('--glance')) {
      await open('#glance')
      const snapshot=await read()
      const glance=async name=>{
        assert.ok(await page.evaluate(()=>window.glancing()),name)
        await shot(name)
      }
      await tick(180000)
      await tool(2)
      await focus({x:-1,z:1.5,y:-0.42},1.35)
      await click(160)
      await tick(95)
      await glance('floor-stop')
      await tick(200)
      await tool(3)
      await click(370)
      await tick(85)
      await glance('bounce')
      await tick(300)
      await tool(2)
      const a=await focus(snapshot.loose[0],1.25)
      assert.equal(a.target?.kind,'loose')
      await click(160)
      await tick(85)
      await glance('deflect')
      assert.equal((await read()).volume,snapshot.volume)
    }
    else if(process.argv.includes('--soil')) {
      for(const name of ['mound','thirty','near','far','hollow','bump']) {
        await open('#'+name)
        await tool(4)
        await tick(250)
        if(name==='bump') {
          const a=await aim(-0.06,2.7,-0.42)
          console.log('Offer',a.offer,'bump',a.bump)
          assert.ok(a.offer && !a.offer.reason && a.bump>0 && a.bump<=tuning.bumpLimit)
          await shot('bump')
          await click(500)
          const b=await read()
          assert.equal(b.count,1)
          assert.equal(b.bump,0)
          await shot('pressed')
        } else await shot(name)
      }
    }
    else if(process.argv.includes('--patches')){
      for(const job of ['dig','ram']) for(const light of ['day','shade']) {
        const scene='patch-'+job+'-'+light
        await open('#'+scene)
        await tick(240000)
        const z=light==='day'?8.1:6.3
        const capture=async (stage,above)=>{
          await page.evaluate(args=>window.inspectSoil(...args),[0,z,above?1.56:light==='day'?0.85:0.95,above?0:-1.52])
          for(let n=0;n<6;n++) await tick(100)
          await shot(scene+'-'+stage+'-'+(above?'above':'stand'))
        }
        await tool(job==='dig'?2:3)
        await capture('before',true)
        await capture('before',false)
        const pitch=Math.atan2((await read()).eye+(job==='dig'?0.2:0.36),1.52)
        await page.evaluate(([z,angle])=>window.inspectSoil(-0.45,z,angle,-1.52),[z,pitch])
        await tick(100)
        const before=await read()
        await input('down')
        if(job==='ram') await tick(Math.round((before.green+0.1)*tuning.meterMs))
        await input('up')
        await tick(job==='dig'?165:140)
        await tick(55)
        await shot(scene+'-puff')
        const after=await read()
        console.log(scene,before.patch,after.patch,after.puffs)
        assert.equal(before.patch,false)
        assert.equal(after.patch,true)
        assert.ok(after.puffs.some(p=>Math.abs(p.x-0.375)<0.05))
        await tick(1200)
        await tool(4)
        await capture('after',false)
        await capture('after',true)
      }
    }
    else if (process.argv.includes('--ground')) {
      await open('#ground')
      await tool(4)
      for(const [name,x,z] of [['bite',-1.28,1.1],['three',1.05,1.17],['hole',1.08,3.4],['layers',1.14,3.65],['buried',-1.42,3.44],['print',-1.26,7.42],['prints',1.1,7.58],['looks',-0.23,9.09],['shade',-0.96,18.16]]) {
        for(const angle of ['stand','above',...(['shade','prints','looks'].includes(name)?['close']:[])]){
          const above=angle!=='stand'
          await page.evaluate(args=>window.inspectSoil(...args),
            [x,z,above?1.56:name==='layers'?1.16:0.905,above?0:name==='shade'?-1.58:name==='layers'?0.93:1.58,!above && ['bite','three','hole'].includes(name),angle==='close'])
          for(let j=0;j<5;j++) await tick(100)
          const view=name+'-'+angle
          await shot(view)
          if(['looks','shade','print','prints'].includes(name)){
            await page.evaluate(()=>document.body.style.filter='grayscale(1)')
            await tick(20)
            await shot(view+'-grey')
            await page.evaluate(()=>document.body.style.filter='')
          }
        }
      }
    }
    else if(process.argv.includes('--mine')) await quarry()
    else if(process.argv.includes('--dress') || process.argv.includes('--partial')) await dressRun(process.argv.includes('--partial'))
    else if (poses) await frames()
    else if (speed || process.argv.includes('--dig-speed')) await measure()
    else if (process.argv.includes('--outline')) await outlines()
    else if (plain && !process.argv.includes('--smoke')) {
      const tapeFile = process.argv.includes('--sweep') ? root+'sweep-'+width+'.json'
        : width===1920 ? root+'inputs-1280.json' : file
      const moves = JSON.parse(await readFile(tapeFile,'utf8'))
      for(const event of moves) {
        if(width===1920 && event[0]==='move') {
          event[1]+=320
          event[2]+=180
        }
        await input(...event)
      }
      assert.equal(await page.locator('#count').innerText(),'3.6 / 36 m')
      console.log('Static control replay', moves.length)
    } else if (!plain) await play()
    else { await tool(2); await look(0,0.8); await walk(0,2); await click(660); await shot('opening-dig') }
    assert.equal(await page.evaluate(()=>window.contexts),0)
    assert.deepEqual(errors,[])
    console.log('No errors or warnings or unexpected requests')
  } catch(e) {
    if(!plain) console.log(JSON.stringify(await read().catch(()=>null))?.slice(0,480))
    await shot('failure')
    throw e
  }
  async function quarry(){
    const b=(await read()).b
    await tool(5)
    await stand(b.x+2.78,b.z)
    await aim(b.x,b.z,0.56)
    await tick(340)
    await bounds('rest')
    await shot('pick-rest')
    await input('down')
    for(let i=1;i<=10;i++){
      for(const [dt,part] of [[165,'wind'],[105,'contact'],[55,'bite'],[65,'recoil'],[100,'ready']]){
        if(i===10 && part==='recoil') await input('up')
        await tick(dt)
        await bounds(part)
        if(i===1 || i===3) await shot('pick'+i+'-'+part)
      }
    }
    await input('up')
    await tick(1050)
    const after=await read()
    console.log('Ten blows',b.remaining,after.b.remaining,after.b.hits,after.loose.length,'clips',[...clips])
    await shot('pick-ten')
    assert.equal(after.b.remaining,b.remaining-3)
    assert.equal(after.b.hits,1)
    assert.equal(after.loose.length,3)
    assert.equal(clips.size,0)
  }
  async function dressRun(partial){
    await open('#dress')
    await tick(180000)
    const b=(await read()).b
    await tool(5)
    await stand(b.x+2.78,b.z)
    await aim(b.x,b.z,0.56)
    await input('down')
    for(let i=0;i<9;i++) {
      await tick(tuning.pickContactMs)
      if(i===8) await input('up')
      await tick(tuning.pickMs-tuning.pickContactMs)
    }
    await tick(4000)
    const mined=(await read()).loose.filter(s=>s.id>=b.nextStone)
    assert.equal(mined.length,3)
    const teaching=page.locator('#teach')
    assert.ok(await teaching.isHidden())
    async function lift(id){
      const s=(await read()).loose.find(a=>a.id===id)
      await tool(4)
      const a=await focus(s,0.63)
      assert.equal(a.target?.index,id,JSON.stringify([s,a.target]))
      await click(360)
      assert.equal((await read()).held,id)
    }
    for(const [i,stone] of mined.toSorted((a,b)=>b.y-a.y).entries()){
      await lift(stone.id)
      assert.equal(await teaching.isVisible(),i===0)
      if(!i){
        assert.equal(await teaching.textContent(),words.dress)
        await shot('teaching')
        const a=await focus({x:0,z:0.9,y:-0.42},0.65)
        assert.equal(a.offer?.reason,'rough')
        await click(90)
        await shot('rough-refusal')
        assert.equal((await read()).held,stone.id)
        assert.equal((await read()).count,0)
      }
      await stand(1.22*(i-1),-2.8)
      await tool(6)
      await tick(1800)
      assert.ok(await teaching.isHidden())
      const s=(await read()).loose.find(a=>a.id===stone.id)
      assert.ok(s.sleeping)
      assert.ok(Math.hypot(s.x-1.22*(i-1),s.z+2.8)<0.1)
    }
    for(const [i,s] of mined.toSorted((a,b)=>b.y-a.y).entries()){
      const find=async()=>(await read()).loose.find(a=>a.id===s.id)
      const a=await focus(await find(),1.12)
      assert.equal(a.target?.index,s.id)
      await tick(300)
      if(!i) await shot('step0')
      await input('down')
      for(let n=1;n<=4;n++){
        await tick(tuning.hammerContactMs)
        await bounds('hammer')
        if(!i && n===1) await shot('hammer-contact')
        if(n===2 || n===4 || (partial && n===3)) await input('up')
        await tick(tuning.hammerMs-tuning.hammerContactMs)
        const state=await read()
        assert.equal(new Map(state.blows).get(s.id),n)
        if(!i) await shot('step'+n)
        if(partial && n===3) {
          assert.equal(clips.size,0)
          console.log('Rough refusal, three carried, interrupted and resumed to three blows')
          return
        }
        if(n===2) {
          await tick(620)
          await input('down')
        }
      }
      if(!i){
        await tool(4)
        await stand(-0.6,-2.8+5)
        await aim(-0.6,-2.8,0.15)
        await shot('pair-five')
        await tool(6)
      }
    }
    for(const [i,s] of mined.entries()){
      await lift(s.id)
      assert.ok(await teaching.isHidden())
      const a=await focus({x:1.6*(i-1),z:0.9,y:-0.42},0.65)
      assert.ok(a.offer && !a.offer.reason)
      await click(400)
      assert.equal((await read()).count,i+1)
    }
    await stand(0,-2.1)
    await look(0,0.46)
    assert.equal(await page.locator('#count').innerText(),words.finished(1.8,tuning.length))
    await shot('three-laid')
    assert.equal(clips.size,0)
    console.log('Mined, carried, dressed and laid',mined.map(s=>s.id),'rough refusal and resume OK')
  }
  async function play(){
    const regular=process.argv.includes('--sweep')
    const measured=regular || process.argv.includes('--offers')
    const gaps=process.argv.includes('--gaps')
    const traces=regular ? 0 : measured ? gaps ? 175 : width===1024 ? 185 : 155 : 900
    let state = await read()
    const b = state.b
    async function clear(list) {
      for(const [i,a] of list.entries()) {
        await act(1,{...a,y:0.19},300)
        if(a.cuts>1) await click(300)
        if(!i) await snap('clear')
      }
    }
    await clear(state.plants)
    assert.equal((await read()).plants.length,0)
    console.log('Cleared')
    async function lift(s) {
      await tool(4)
      let a=await focus(s,0.28)
      if(a.target?.kind!=='loose') a=await focus(s,-0.26)
      if(a.target?.kind!=='loose') throw Error('lift '+JSON.stringify([s,a.target]))
      await click(300)
      assert.notEqual((await read()).held,null)
    }
    async function dressedLift(s) {
      await tool(6)
      let a=await focus(s,0.65)
      if(a.target?.kind!=='loose') a=await focus(s,-0.48)
      assert.equal(a.target?.kind,'loose',JSON.stringify([s,a.target]))
      const id=a.target.index
      await input('down')
      for(let i=0;i<tuning.dressBlows;i++){
        await tick(tuning.hammerContactMs)
        if(i===tuning.dressBlows-1) await input('up')
        await tick(tuning.hammerMs-tuning.hammerContactMs)
      }
      const state=await read()
      assert.equal(new Map(state.blows).get(id),tuning.dressBlows)
      await lift(state.loose.find(a=>a.id===id))
      assert.equal((await read()).held,id)
    }
    let lifted=0
    async function collect(){
      await tick(1400)
      for(const s of (await read()).loose.filter(s=>Math.abs(s.x)<2.7)) {
        await lift(s)
        await focus({x:-3.05,z:(regular?-2:0.4)+lifted++*0.88})
        await click(600)
        assert.equal((await read()).held,null)
      }
    }
    const clamp = (v,min,max)=>Math.min(max,Math.max(v,min))
    const goal = p=>({x:clamp(p.x,-2.34,2.34),z:clamp(p.z,0.07,35.93),y:p.y??-0.19})
    const dig = async (p, d=0.13, n=1)=>{
      await tool(2)
      const q=p.depth ? {...p,x:clamp(p.x,-2.37,2.37),z:clamp(p.z,0.03,35.97)} : goal(p)
      await stand(q.x-(regular?Math.sign(q.x):1)*Math.abs(d),q.z)
      const a=await aim(q.x,q.z,q.y)
      await input('down')
      for(let j=1;j<n;j++) {
        await tick(tuning.digContactMs)
        await tick(tuning.strokeMs-tuning.digContactMs)
      }
      await input('up')
      await tick(160)
      await tick(200)
      if((await read()).loose.some(s=>Math.abs(s.x)<2.7)) await collect()
      return a
    }
    // Fixed, overlapping sweeps from the middle out. The route never
    // reads the trace location to direct either tool.
    const lanes=[]
    for(let i=0;i<6;i++) for(const sign of [1,-1]) for(let j=0;j<16;j++) {
      lanes.push({x:sign*(0.2+i*0.39),z:(j+0.5)*0.26})
    }
    const cuts=regular ? lanes : sweep(0,3.6,false).sort((a,b)=>a.x-b.x || a.z-b.z)
    for (const [i,p] of cuts.entries()){
      await dig(p,0.11,regular?3:2)
      if(i===5) await snap('digging')
      if(i===2) { await tick(100); await snap('flight') }
      if(i%15===0) console.log('cut',i)
    }
    // Cut in from the exposed sides. A remnant of cover can be too
    // small to hit directly between the stone and a slumped face.
    const first=state.buried[0]
    for (const dz of [-0.46,0.46]) for (const dx of [0,-0.31,0.31]) {
      if (lifted || regular) break
      await dig({x:first.x+dx,z:first.z+dz},0.12,2)
    }
    let last, repeat=0
    for(let i=0;i<traces;i++){
      state=await read()
      if (!state.dig) {
        if (state.flights.length) {await tick(1100);continue}
        break
      }
      const p=state.dig
      const k=[p.x,p.z].join()
      repeat=last===k ? repeat+1 : 0
      if (repeat>10) throw Error('stuck '+JSON.stringify(p))
      last=k
      if (repeat>=2) p.x+= (repeat%2?0.14:-0.14)
      const a=await dig(p,repeat%2?-0.12:0.13)
      if(i%10===0 || repeat>6) console.log('dig',i,p.x,p.z,a.target?.kind,lifted)
    }
    if(!measured){
      assert.ok(lifted>=1)
      assert.ok(!(await read()).dig)
    }
    console.log('Dug',lifted)
    await tool(3)
    const stamps = sweep(0,3.6,true)
    for(let i=0;i<100;i++) {
      state=await read()
      if(!state.ram || (measured && i>=stamps.length)) break
      if(gaps && (i===2 || i===10)) continue
      const p=stamps[i]??state.ram
      await focus({...goal(p),y:-0.392})
      await input('down')
      if(i===0 && !regular) {
        await tick(300)
        await snap('late')
        await tick(tuning.meterMs-300)
        await tick(580)
        await input('up')
        await tick(290)
        await snap('half-ram')
      } else {
        await tick(Math.round((state.green+0.1)*tuning.meterMs))
        await input('up')
        await tick(355)
      }
      if(i===3) await snap('ramming')
    }
    if(!measured) assert.ok(!(await read()).ram)
    console.log('Rammed')
    if(!measured){
      await stand(0,0.7)
      await look(0,0.68)
      await snap('in-bed')
      assert.ok((await read()).eye<tuning.eye-0.32)
    }
    await tool(5)
    await stand(b.x+2.35,b.z)
    await aim(b.x,b.z,0.44)
    await input('down')
    for(let i=0;i<3*(6-lifted);i++) await tick(490)
    await input('up')
    await tick(4400)
    state=await read()
    console.log('Mining',state.loose.length)
    assert.ok(state.loose.length>=6)
    await snap('quarry')
    const places = Array.from({length:6},(_,i)=>({x:1.6*(i%3-1),z:0.9+1.8*Math.floor(i/3),y:-0.42}))
    if(measured){
      let failures=0
      for(const p of places){
        state=await read()
        if(state.held===null) await dressedLift(state.loose.toSorted((a,b)=>b.y-a.y)[0])
        const hit=await focus(p,0.65)
        const measurement=await page.evaluate(()=>window.measure())
        await click(400)
        const after=await read()
        console.log('attempt',JSON.stringify({...measurement,held:after.held}))
        if(hit.offer.reason) failures++
        assert.equal(after.held!==null,!!hit.offer.reason)
      }
      console.log('Refusals',failures,'of',places.length)
      if(regular){
        await stand(0,-1.7)
        await look(0,0.51)
        await snap('sweep-end')
        assert.equal((await read()).count,6)
        await writeFile(root+'sweep-'+width+'.json',JSON.stringify(tape))
      }
      return
    }
    for (const [i,n] of [2,0,1,4,5,3].entries()) {
      state=await read()
      const stone=state.loose.toSorted((a,b)=>b.y-a.y)[0]
      await dressedLift(stone)
      if(!i) {
        await focus({x:0,z:5.9})
        await click(240)
        assert.notEqual((await read()).held,null)
      }
      const hit=await focus(places[n],0.65)
      if (!hit.offer || hit.offer.reason) throw Error('offer '+JSON.stringify([n,hit.offer,hit.target]))
      if(!i) await snap('solid')
      await click(400)
      assert.equal((await read()).count,i+1)
      if(!i) {
        await click(300)
        assert.equal((await read()).count,0)
        await aim(places[n].x,places[n].z,-0.42)
        await click(400)
        assert.equal((await read()).count,1)
      }
      if(i===4) {
        await stand(0,-1)
        await look(0,0.71)
        await snap('scattered')
      }
      console.log('Paved',i+1)
    }
    await stand(0,0.7)
    await look(0,0.58)
    await snap('on-road')
    assert.ok((await read()).eye>tuning.eye)
    await stand(0,-1.7)
    await look(0,0.51)
    await snap('stretch')
    assert.equal(await page.locator('#count').innerText(),'3.6 / 36 m')
    await tool(2)
    await stand(0,5.25)
    await aim(0,4.37,0)
    await click(165)
    await tick(150)
    await aim(0,1.5,0.55)
    await tick(102)
    await snap('cast')
    await tick(1100)
    await stand(0,-0.36)
    await look(0,0.74)
    await snap('dirty')
    assert.ok((await read()).soiled)
    for(let i=0;i<55;i++){
      const d=(await read()).dirty
      if(!d) break
      await dig(d,0.14)
      await tick(800)
      if(i%6===0) console.log('clean',i,d.x,d.z,d.depth)
    }
    assert.equal((await read()).soiled,0)
    await stand(0,-0.36)
    await look(0,0.74)
    await snap('clean')
    assert.equal((await read()).count,6)
    const bank=()=>page.evaluate(()=>window.bank())
    const original=await bank()
    console.log('Bank',original)
    await stand(Math.min(4.94,original.peak.x),original.peak.z)
    await look(-1.57,0.69)
    await snap('on-bank')
    assert.ok((await read()).eye>tuning.eye+0.18)
    for(let i=0;i<320;i++){
      const {peak,center}=await bank()
      if(i%20===0) console.log('Moving',i,peak,center)
      if(center>=original.center+2){
        await tick(2000)
        if((await bank()).center>=original.center+2) break
      }
      await stand(Math.min(4.92,peak.x),peak.z-0.55)
      const aimed=await aim(peak.x,peak.z,peak.y)
      if(i%20===0) console.log(aimed.point,aimed.target)
      await click(160)
      await tick(200)
      if(i%4===3) await tick(900)
    }
    await tick(2000)
    const after=await bank()
    console.log('Moved',after)
    assert.ok(after.center>=original.center+2)
    await stand(3.7,0.5)
    await look(0,0.49)
    await snap('moved')
    await tool(4)
    await focus(places[1],0.44)
    await click(310)
    const carrying=await read()
    assert.notEqual(carrying.held,null)
    await tool(2)
    await tick(2000)
    const dropped=await read()
    assert.equal(dropped.held,null)
    const s=dropped.loose.find(a=>a.id===carrying.held)
    assert.ok(Math.hypot(s.x-dropped.x,s.z-dropped.z)<0.5)
    await snap('dropped')
    await lift(s)
    await focus(places[1],0.44)
    await click(310)
    assert.equal((await read()).count,6)
    await writeFile(file,JSON.stringify(tape))
  }
  async function outlines(){
    await open('#outline')
    await tool(4)
    for (const [name,x,z,y] of [
      ['edge',2.1,4,-0.42],['shallow',0,10,0],['loose',0,7,-0.36],['stone',1.6,2.7,-0.17],
      ['plant',0,14,0],['overlap',-1.6,0.9,0],['valid',0,2.7,-0.42],
    ]) {
      const p = name==='plant' ? (await read()).plants[0] : {x,z,y}
      const a = await focus(p,1.13)
      console.log('outline',name,a.offer?.reason)
      assert.equal(a.offer?.reason,name==='valid'?undefined:name)
      await tick(230)
      await shot(name)
    }
    await stand(0,3.3)
    await tool(1)
    await look(0,0.53)
    await shot('looks')
    await open('#finish')
    assert.equal((await read()).count,60)
    assert.ok(await page.getByText('The road is finished.').isVisible())
    await shot('finished')
  }
  async function measure(){
    await open(speed ? '#speed' : '#dig-speed')
    const a = await read()
    if (speed) {
      assert.ok(!a.b)
      assert.equal(a.count,60)
      assert.ok(await page.getByText('The road is finished.').isVisible())
    } else {
      await tool(2)
      await tick(120)
      await mouse.down()
    }
    await page.clock.resume()
    await keyboard.down('KeyW')
    const times = await page.evaluate(async () => {
      const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(document.timeline.currentTime)))
      const times=[]
      let prev=await frame()
      while(times.length<300){
        const now=await frame()
        if(now>prev) times.push(now-prev)
        prev=now
      }
      return times.sort((a,b)=>a-b)
    })
    await keyboard.up('KeyW')
    if (!speed) await mouse.up()
    const rows = await page.evaluate(()=>window.stats)
    await writeFile(root+(speed?'walk':'dig')+width+'.json',JSON.stringify(rows))
    const frames = rows.slice(1).map(([ms,cpu,seed,active],i)=>[i,Math.round(ms-rows[i][0]),cpu,seed!==rows[i][2],active])
    console.log('Long frames',JSON.stringify(frames.filter(a=>a[1]>34||a[2]>24).slice(-10)))
    const end = await read()
    if (!speed) assert.ok(end.volume>0)
    assert.ok(end.z>a.z+9)
    await shot(speed?'walked':'held-dig')
    console.log('moved',end.z-a.z,'landed volume',end.volume)
    console.log(width,a.count,a.loose.length,'300 frames median p95 max ms',times[149],times[284],times[299])
  }
} finally {
  await browser.close()
  server.close()
}
