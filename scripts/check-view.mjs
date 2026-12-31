import { build } from 'vite'
import { execFileSync } from 'node:child_process'
import { tuning } from '../src/tuning.ts'
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { extname } from 'node:path'
import assert from 'node:assert/strict'

// The observer build is opt-in. Its only additions are a read-only
// snapshot for routing mouse/keyboard input and order-driven end scenes.
const root = 'artifacts/fix10/'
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
      return code.replace('landscape(material)', `
        import { observe, prepare } from '../scripts/scenes.ts'
        prepare(road,camera)
        landscape(material)
      `) + '\nobserve(road,camera,scene,aim)'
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
  }
  async function aim(x,z,y=0) {
    const p = await read()
    await look(Math.atan2(x-p.x,z-p.z),Math.atan2(tuning.eye-y,Math.hypot(x-p.x,z-p.z)))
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
    window.tones = []
    const begin = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function(...args) {
      window.tones.push([this.type,this.context.state])
      return begin.apply(this,args)
    }
  })
  const stamp = 'Stage 1 · 11 · ' + execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim()
  async function open(scene='') {
    if(scene) await page.goto('about:blank')
    await page.goto(host+'/stage/index.html'+scene)
    await page.getByText(stamp,{exact:true}).waitFor({timeout:30000})
    await wait(350)
    if (!scene) await page.clock.pauseAt(new Date(epoch.getTime()+30000))
    await advance(50)
    await advance(50)
    await shot('start'+scene.slice(1))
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
      await tick(20)
      await bounds(name)
      await shot(name+'-'+w+'x'+h)
    }
  }
  async function frames() {
    await look(0,0.24)
    for (const n of [1,2,3,4,5]) {
      await tool(n)
      await tick(150)
      await tick(150)
      await series('tool'+n)
    }
    await tool(3)
    await stand(-1.55,-0.5)
    await aim(-1.55,1)
    await input('down')
    await tick(270)
    await series('raised')
    await input('up')
    for(let i=0;i<25;i++){await tick(24);await bounds('ram')}
    await tool(2)
    await input('down')
    for(let i=0;i<12;i++){await tick(23);await bounds('dig')}
    await series('dig')
    await input('up')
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
    for(let i=0;i<24;i++){await tick(21);await bounds('pick')}
    await tick(490)
    await tick(490)
    await input('up')
    await tick(2400)
    const s = (await read()).loose[0]
    await act(4,s,400)
    assert.equal((await read()).held,s.id)
    await look(0,0.2)
    await series('held')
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
    else if (poses) await frames()
    else if (speed) await measure()
    else if (plain && !process.argv.includes('--smoke')) {
      const moves = JSON.parse(await readFile(width===1920 ? root+'inputs-1280.json' : file,'utf8'))
      for(const event of moves) {
        if(width===1920 && event[0]==='move') {
          event[1]+=320
          event[2]+=180
        }
        await input(...event)
      }
      assert.equal(await page.locator('#count').innerText(),'10.8 / 144 m')
      assert.equal(await page.evaluate(()=>window.tones.filter(t=>t[0]==='sine').length),19)
      console.log('Static control replay', moves.length)
    } else if (!plain) await play()
    else { await tool(2); await look(0,0.8); await walk(0,2); await click(660); await shot('opening-dig') }
    assert.deepEqual(errors,[])
    console.log('No errors or warnings or unexpected requests')
  } catch(e) {
    if(!plain) console.log(JSON.stringify(await read().catch(()=>null))?.slice(0,480))
    await shot('failure')
    throw e
  }
  async function play(){
    let state = await read()
    const s = state.buried[0]
    const b = state.b
    async function clear(list) {
      for(const [i,a] of list.entries()) {
        await act(1,{...a,y:0.19},300)
        if(a.cuts>1) await click(300)
        if(!i) await snap('clear')
      }
    }
    await tool(2)
    for(const dx of [-1,1]) for(let n=0;n<3;n++) await act(2,{x:0.28+dx*0.82,z:1.22},570)
    await stand(0,-0.63)
    await look(0,0.87)
    await snap('roots')
    await clear(state.plants)
    assert.equal((await read()).plants.length,0)
    console.log('Cleared')
    const rock = {x:s.x+0.49,z:s.z}
    for (const [i,name] of ['quarter','half','free','extra'].entries()){
      await tool(2)
      await focus({...rock,y:-0.12*i})
      await click(285)
      await stand(s.x+1.53,s.z-1.09)
      await aim(s.x,s.z,-0.19)
      await snap(name)
      await tick(350)
      state=await read()
      console.log(name,state.buried[0]?.exposure,state.loose.length)
      if(state.loose.length) break
      if(!i) {
        await act(4,s,140)
        assert.equal((await read()).held,null)
        await snap('rocking')
        await tick(400)
      }
    }
    await tick(2200)
    await snap('settled')
    async function lift(s) {
      await tool(4)
      let a=await focus(s,0.28)
      if(a.target?.kind!=='loose') a=await focus(s,-0.26)
      if(a.target?.kind!=='loose') throw Error('lift '+JSON.stringify([s,a.target]))
      await click(300)
      assert.notEqual((await read()).held,null)
    }
    let lifted=0
    async function collect(){
      await tick(1400)
      for(const s of (await read()).loose.filter(s=>Math.abs(s.x)<2.7)) {
        await lift(s)
        await focus({x:3.05,z:0.4+lifted++*0.88})
        await click(600)
        assert.equal((await read()).held,null)
      }
    }
    await collect()
    let last, repeat=0
    for(let i=0;i<230;i++){
      state=await read()
      if (!state.dig) break
      const p=state.dig
      const k=JSON.stringify(p.p)
      repeat=last===k ? repeat+1 : 0
      if (repeat>8) throw Error('stuck '+JSON.stringify(p))
      last=k
      await tool(2)
      const a=await focus(p,repeat>4?-0.15:0.19)
      await click(570)
      if(i%20===0) console.log('dig',i,p.p.z,a.target?.kind,lifted)
      if((await read()).loose.some(s=>Math.abs(s.x)<2.7)) await collect()
      if(i===4) await snap('digging')
    }
    assert.ok(lifted>=2)
    assert.ok(!(await read()).dig)
    console.log('Dug',lifted)
    await tool(3)
    for(let i=0;i<60;i++) {
      state=await read()
      if(!state.ram) break
      const p=state.ram
      await focus(p)
      await input('down')
      if(i===0) {
        await tick(1010)
        await tick(580)
        await input('up')
        await snap('half-ram')
      } else {
        await tick(Math.round((state.green+0.1)*1000))
        await input('up')
        await tick(380)
      }
      if(i===3) await snap('ramming')
    }
    assert.ok(!(await read()).ram)
    console.log('Rammed')
    await tool(5)
    await stand(b.x+2.35,b.z)
    await aim(b.x,b.z,0.44)
    await input('down')
    for(let i=0;i<3*(18-lifted);i++) await tick(490)
    await input('up')
    await tick(4400)
    state=await read()
    console.log('Mining',state.loose.length)
    assert.ok(state.loose.length>=18)
    await snap('quarry')
    const places = Array.from({length:18},(_,i)=>({x:1.6*(i%3-1),z:0.9+1.8*Math.floor(i/3),y:-0.42}))
    for (const [i,n] of [2,0,1,4,8,6,5,3,10,14,7,9,12,11,16,15,17,13].entries()) {
      state=await read()
      const stone=state.loose.toSorted((a,b)=>b.y-a.y)[0]
      await lift(stone)
      if(!i) {
        await focus({x:0,z:11.8})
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
    await stand(0,-1.7)
    await look(0,0.51)
    await snap('stretch')
    assert.equal(await page.locator('#count').innerText(),'10.8 / 144 m')
    await writeFile(file,JSON.stringify(tape))
  }
  async function measure(){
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
    assert.equal((await read()).count,240)
    assert.ok(await page.getByText('The road is finished.').isVisible())
    await shot('finished')
    await open('#speed')
    const a = await read()
    assert.ok(!a.b)
    assert.equal(a.count,120)
    await shot('speed')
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
    console.log(width,a.count,a.loose.length,'300 frames median p95 max ms',times[149],times[284],times[299])
  }
} finally {
  await browser.close()
  server.close()
}
