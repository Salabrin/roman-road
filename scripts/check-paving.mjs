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
const root = 'artifacts/fix17/'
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
        import { observe, prepare } from '../scripts/paving-scenes.ts'
        prepare(road,camera)
        landscape(material)
      `).replace('  scene.render()', `
        if(window.above){
          const {x,z,height,yaw=0,pitch=Math.PI/2}=window.above
          camera.position.set(x,height,z)
          camera.rotation.set(pitch,yaw,0)
          scene.getTransformNodeByName('foreground').setEnabled(false)
        }
        scene.render()
      `) + `\nobserve(road,camera,aim,()=>angle)`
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
  const file = folder + (process.argv[2]??'--basic') + '-inputs-' + width + '.json'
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
  const stamp = 'Stage 1 · 18 · ' + execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim()
  async function open(scene='') {
    if(scene) await page.goto('about:blank')
    await page.goto(host+'/stage/index.html'+scene)
    await page.getByText(stamp,{exact:true}).waitFor({timeout:90000})
    await wait(350)
    await page.clock.pauseAt(new Date(epoch.getTime()+30000))
    await advance(50)
    await advance(50)
    if (!plain || !process.argv.includes('--smoke')) await shot('start'+scene.slice(1))

    await mouse.click(width/2,height/2)
    await wait(70)
    assert.ok(await page.evaluate(()=>!!document.pointerLockElement))
    await advance(50)
    console.log(stamp,scene)
  }
  const finished=process.argv.includes('--finish')
  const patch=finished || process.argv.includes('--patch')
  const joint=process.argv.includes('--joint')
  const special=['trim','garden','yard'].find(n=>process.argv.includes('--'+n))
  await open(finished?'#finish':special?'#'+special:joint?'#joint':patch?'#patch':process.argv.includes('--lumps')?'#lumps':'')
  if(plain) {
    if(process.argv.includes('--smoke')){
      for(let i=1;i<=5;i++) await tool(i)
      await tick(200)
      assert.equal(await page.locator('#tool b').textContent(),'5')
    }else{
      const events=JSON.parse(await readFile(root+'screens/--basic-inputs-'+width+'.json','utf8'))
      for(const [command,...args] of events) await input(command,...args)
      assert.equal(await page.locator('#tool b').textContent(),'4')
      assert.equal(await page.locator('#tool span').textContent(),words.tool.hands)
      console.log('replayed',events.length)
    }
  } else if(special==='garden'){
    await tool(1)
    for(const a of (await read()).plants){
      const kind=a.cuts
      await stand(a.x,a.z-2.18)
      await aim(a.x,a.z,[0,0.16,0.29,0.51][kind])
      await snap('plant'+kind+'-0')
      for(let i=1;i<=kind;i++){
        const hit=await aim(a.x,a.z,kind===3?0.22:0.14)
        assert.equal(hit.target?.kind,'clump')
        await click(158)
        await snap('fall'+kind+'-'+i)
        await tick(560)
        const remaining=(await read()).plants.find(b=>b.x===a.x)?.cuts??0
        assert.equal(remaining,kind-i)
        await snap('plant'+kind+'-'+i)
      }
    }
  } else if(special==='yard'){
    const {loose}=await read()
    await tool(4)
    await stand(0,-3.05)
    await aim(0,-1.57,0.12)
    await snap('siblings')
    for(const [i,a] of loose.entries()){
      await aim(a.x,a.z,a.y)
      await click(380)
      assert.equal((await read()).stack.length,Math.min(i+1,4))
    }
    assert.equal((await read()).held,loose[3].id)
    await aim(0,-1.57)
    await snap('four')
    await aim(-0.62,-3)
    await click(600)
    assert.equal((await read()).held,loose[2].id)
    await tool(1)
    await tick(1800)
    assert.equal((await read()).stack.length,0)
    await stand(0,-4.6)
    await aim(0,-3.05,0.3)
    await snap('pile')
  } else if(special==='trim'){
    await tool(4)
    const s=await aim(0.078,1.53,-tuning.firmDepth)
    assert.ok(s.offer.waste.length && !s.offer.reason)
    await snap('trim')
    await click(96)
    await snap('chips')
    await tick(540)
    const after=await read()
    assert.deepEqual(after.last.vertices,s.offer.vertices)
    await snap('trimmed')
  } else if(joint){
    await tool(4)
    const s=await aim(0.35,1.53,-tuning.firmDepth)
    const move=Math.hypot(s.offer.x-s.point.x,s.offer.z-s.point.z)
    console.log('slide',move,s.offer.angle)
    assert.ok(move>0.005 && !s.offer.reason)
    await snap('slide')
    await click(84)
    await snap('filling')
    await tick(560)
    const after=await read()
    assert.deepEqual(after.last.vertices,s.offer.vertices)
    assert.ok(after.sand>0)
    await snap('joint')
    await aim(s.offer.x,s.offer.z,-tuning.firmDepth+tuning.bedRise)
    await click(450)
    const lifted=await read()
    assert.equal(lifted.sand,0)
    assert.equal(lifted.count,1)
  } else if(patch){
    await tool(4)
    await tick(750)
    const prefix=finished?'finished-':''
    if(finished){
      const p=await read()
      assert.ok(p.metres>=3)
      console.log('Completed',p.metres,p.count)
    }
    await snap(prefix+'standing')
    await page.evaluate(()=>window.above={x:0,z:1.53,height:2.4})
    await tick(100)
    await snap(prefix+'above')
    await page.evaluate(()=>window.above={x:0,z:1.53,height:0.8})
    await tick(100)
    await snap(prefix+'detail')
    await page.evaluate(()=>window.above={x:-3.24,z:1.45,height:1.75,yaw:Math.PI/2,pitch:0.56})
    await tick(100)
    await snap(prefix+'verge')
    await page.evaluate(done=>window.above={x:2.04,z:done?3.62:3.08,height:0.19,yaw:Math.PI,pitch:0.28},finished)
    await tick(100)
    await snap(prefix+'section')
  } else if(process.argv.includes('--lumps')){
    await tool(4)
    const s=await aim(0,0.3,-tuning.firmDepth)
    console.log('before',s.offer,s.lumps)
    assert.ok(s.lumps>0 && s.offer && !s.offer.reason)
    await snap('before')
    await click(120)
    await snap('puff')
    await tick(380)
    const after=await read()
    assert.equal(after.count,1)
    assert.equal(after.lumps,0)
    await snap('after')
  } else {
    const check=async(test,label)=>{
      const p=await read()
      if(!test(p)) console.log('failed',label,JSON.stringify(p))
      assert.ok(test(p),label)
      console.log('passed',label)
      return p
    }
    const {plants,b,block}=await read()
    for(let i=0;i<plants[0].cuts;i++) await act(1,plants[0],180)
    await check(p=>p.plants.length===plants.length-1,'clear')
    await tool(2)
    await stand(-0.6,0.1)
    const at={x:-1.68,z:0.9}
    const s=await read()
    for(const dx of [-0.19,0.19]) for(const dz of [-0.19,0.19]){
      await aim(at.x+dx,at.z+dz,0)
      await input('down')
      for(let k=0;k<3;k++){
        await aim(at.x+dx,at.z+dz,k?-tuning.firmDepth:0)
        await tick(365)
      }
      await input('up')
    }
    await tick(500)
    await check(p=>p.bite!==s.bite,'dig')
    await tool(3)
    await aim(at.x,at.z,-tuning.firmDepth)
    await input('down')
    await tick(Math.round(((await read()).green+0.1)*tuning.meterMs))
    await input('up')
    await tick(390)
    await check(p=>p.firm>20,'ram')
    await tool(5)
    await stand(b.x+2.32,b.z)
    await aim(b.x,b.z,0.85)
    await input('down')
    for(let i=0;i<3;i++) await tick(tuning.pickMs+15)
    await input('up')
    await tick(2000)
    const mined=await check(p=>p.loose.length===1,'mine')
    await tool(4)
    const rock=mined.loose[0]
    await focus(rock,1.1)
    await snap('rough')
    await click()
    await check(p=>p.held===rock.id,'carry rough stone')
    assert.equal(await page.locator('#teach').textContent(),words.split)
    await tool(6)
    await tick(40)
    assert.equal(await page.locator('#tool b').textContent(),'4')
    await focus({...block,y:tuning.blockHeight},1.5)
    await snap('empty')
    await click(380)
    await check(p=>p.block.load===rock.id,'load')
    await snap('loaded')
    await input('down')
    await tick(145)
    await snap('hammer')
    await tick(320)
    await input('up')
    await tick(100)
    await check(p=>p.block.hits===1,'first blow')
    await input('down')
    for(let i=0;i<4;i++) await tick(475)
    await input('up')
    await tick(2200)
    const split=await check(p=>[2,3].includes(p.loose.length)&&p.block.load===null,'split')
    await stand(block.x+0.65,block.z-2.25)
    await aim(block.x,block.z,0.3)
    await snap('slabs')
    await focus({...block,y:0.55},1.5)
    await aim(block.x,block.z,0.55)
    await click(400)
    await check(p=>p.block.carried,'lift block')
    await input('walk','KeyS',580)
    await snap('carried')
    await aim(block.x,block.z-3.9)
    await click(250)
    await check(p=>!p.block.carried && p.block.z<block.z-3,'set block')
    const slab=split.loose[0]
    await focus(slab,0.9)
    await click(350)
    await check(p=>p.held===slab.id,'carry slab')
    assert.equal(await page.locator('#teach').textContent(),words.turn)
    await snap('hands')
    await input('key','KeyQ')
    await check(p=>p.angle>0,'Q')
    await input('key','KeyE')
    await input('wheel',0,91)
    await wait(120)
    await check(p=>p.angle<0,'E and wheel')
    await input('key','KeyQ')
    await stand(at.x,at.z-1.26)
    await aim(at.x,at.z,-tuning.firmDepth)
    await snap('offer')
    await click(400)
    await check(p=>p.count===1,'lay')
    await aim(at.x,at.z,-tuning.firmDepth+tuning.bedRise)
    await click()
    await check(p=>!p.count && p.held===slab.id,'lift laid slab')
    assert.ok(await page.locator('#teach').isHidden())
    const site=(await read()).block
    await focus({...site,y:tuning.blockHeight},1.35)
    await click()
    await check(p=>p.block.load===slab.id,'load slab')
    await input('down')
    await tick(355)
    await input('up')
    await tick(1400)
    await check(p=>p.block.load===null && p.loose.length===split.loose.length+1,'cut slab')
    await snap('cut')
    await tick(500)
    await snap('settled')
  }
  await writeFile(file,JSON.stringify(tape))
  assert.deepEqual(errors,[])
  console.log('PASS',width,height,stamp)
} finally {
  await browser.close()
  server.close()
}
