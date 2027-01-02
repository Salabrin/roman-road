import {obstacles as colliders} from '../src/rules/limbs.ts'
import {route} from './survey-walk.mjs'
import { checkView, recordView } from './check-camera.mjs'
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
const clearing=process.argv.includes('--clearing')
const removal=process.argv.includes('--removal')
const brushTrial=process.argv.includes('--brush')
const labour=brushTrial||removal||clearing||process.argv.includes('--labour')
const cameraTest=labour||process.argv.includes('--camera') || process.argv.includes('--survey')
const root='artifacts/stage2/'
const direct=process.argv.includes('--direct'),finish=process.argv.includes('--finish')
const loop=process.argv.includes('--loop'),survey=process.argv.includes('--survey')
const pull=process.argv.includes('--pull')
const tapeName=brushTrial?'brush':removal?'removal':clearing?'clearing':labour?'labour':pull?'pull':loop?'loop':survey?'survey':direct?'direct':finish?'finish':cameraTest?'camera':'basic'
const finishTape=finish?JSON.parse(await readFile(root+'tape.json','utf8')):[]
const last=finishTape.at(-2)
const plain = process.argv.includes('--static')
const width = Number(process.env.WIDTH || 1280)
const height = width === 1024 ? 768 : width === 1920 ? 1080 : 720
const output=root+tapeName+'-'+width
if (!plain) await build({
  logLevel: 'warn',
  build: { outDir: output, emptyOutDir: false },
  plugins: [{
    name: 'observe', enforce: 'pre',
    transform(code, id) {
      if(cameraTest && id.endsWith('/src/view/feedback.ts')) return code.replace('tracks.push(print)', 'tracks.push(print); window.lastPrint={x,z,yaw}')
      if (!id.endsWith('/src/main.ts')) return
      return code.replace('const road = start(seed)',finish?`const road=start(seed,seed===42?6.85:t.gateDistance)
        if(seed===42)for(const step of window.tape){
          if(typeof step==='number')advance(road,step)
          else if(!apply(road,step))throw Error(JSON.stringify(step))
        }
        if(seed===42)camera.position.set(${last?.point.x},t.eye,${last?.point.z}-.5)`:'const road = start(seed)').replace('landscape(material,road)', `
        import { observe } from '../scripts/paving-scenes.ts'
        landscape(material,road)
        window.testLight=light
      `).replace('  scene.render()\n  camera.rotation.x=pitch', `
        if(window.restore){
          camera.position.set(${last?.point.x??0},t.eye,${last?.point.z??0}-.5)
          scene.getTransformNodeByName('foreground').setEnabled(true)
          camera.rotation.set(.31,0,0)
          window.restore=false
        }
        if(window.above){
          const {x,z,height,yaw=0,pitch=Math.PI/2}=window.above
          camera.position.set(x,height,z)
          camera.rotation.set(pitch,yaw,0)
          scene.getTransformNodeByName('foreground').setEnabled(false)
        }
        scene.render()
        camera.rotation.x=pitch
      `) + `\nobserve(road,camera,aim,()=>angle,${clearing||removal||brushTrial})`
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
  if(cameraTest) await page.addInitScript(recordView)
  if(finish)await page.addInitScript(tape=>window.tape=tape,finishTape.slice(0,-2))
  let previousView
  const mouse = page.mouse
  const keyboard = page.keyboard
  const key = code => keyboard.press(code)
  const advance = ms => page.clock.fastForward(ms)
  const file = folder + tapeName + '-inputs-' + width + '.json'
  const tape = []
  async function input(command, ...args) {
    tape.push([command,...args])
    if(command==='poleCue'){
      assert.equal(await page.locator('#hint').textContent(),args[0])
      assert.equal(await page.locator('#tool span').textContent(),words.survey+' × '+args[1])
      assert.ok(!await page.locator('#stretch').isVisible())
    }else if(command==='progress')assert.equal(await page.locator('#count').textContent(),args[0])
    else if(command==='view'){
      const [name,yaw,pitch,walk]=args
      previousView=await checkView(page,name,yaw,pitch,previousView,walk)
    }
    else if (command === 'advance') await advance(args[0])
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
  const read = async () => JSON.parse(await page.evaluate(()=>JSON.stringify(window.readGame())))
  async function look(yaw,pitch) {
    await input('move',width/2+Math.round(yaw/tuning.sensitivity),height/2+Math.round((pitch-0.31)/tuning.sensitivity))
    await tick(32)
    await tick(24)
  }
  async function walk(dx,dz) {
    const ms = Math.round(Math.abs(dx||dz)*1000/tuning.speed/await page.evaluate(()=>window.readGame().factor))
    if(ms>=18) await input('walk',dx ? dx>0?'KeyD':'KeyA' : dz>0?'KeyW':'KeyS',ms)
  }
  async function go(x,z,reach=.17){
    await look(0,.7)
    const start=await read()
    let p=start
    for(const q of route(start,x,z,reach)){
      await walk(q.x-p.x,0)
      await walk(0,q.z-p.z)
      p=q
    }
    await tick(90)
    return read()
  }
  async function stand(x,z) {
    await look(0,0.9)
    let p = await read()
    if(Math.abs(p.x)>2.85 || z>2 || Math.abs(x)>2.85){
      await go(x,z)
      return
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
  async function quarterTurns(name,walkTest=false){
    if(!cameraTest) return
    await tick(600)
    await look(0,0)
    await input('view',name+' forward',0,0)
    await look(Math.PI/2,0)
    await input('view',name+' right',Math.PI/2,0)
    await snap(name+'-right')
    if(walkTest){
      const ms=370,d=tuning.speed*ms/1000
      await input('walk','KeyW',ms)
      await tick(55)
      await input('view','walk east',Math.PI/2,0,d)
      const print=await page.evaluate(()=>window.lastPrint)
      const feet=await read()
      assert.ok(print && Math.abs(print.yaw-Math.PI/2)<0.002,'footprint heading')
      assert.ok(Math.abs(print.z-feet.z)<0.102 && print.x<=feet.x+0.001 && print.x>feet.x-0.56,'footprint on walking path')
      await input('walk','KeyS',ms)
      await tick(55)
      await input('view','walk back',Math.PI/2,0,-d)
    }
    await look(0,0)
    await look(-Math.PI/2,0)
    await input('view',name+' left',-Math.PI/2,0)
    await snap(name+'-left')
    await look(-Math.PI/2,-0.25)
    await input('view',name+' up',-Math.PI/2,-0.25)
    await look(-Math.PI/2,1.1)
    await input('view',name+' down',-Math.PI/2,1.1)
    const s=await read()
    const target=s.point
    assert.ok(target && s.inReach,name+' aim in reach')
    const view=await page.evaluate(()=>window.view)
    const dx=target.x-view.x,dz=target.z-view.z
    assert.ok(dx<0 && Math.abs(dz)<0.006 && Math.abs(Math.atan2(view.y-target.y,Math.hypot(dx,dz))-view.pitch)<0.002,name+' aim on centre ray')
    await look(0,0)
    await input('view',name+' return',0,0)
  }
  const click = async (ms=80) => {await input('down'); await input('up'); await tick(ms)}
  async function clearTree(tree){
    const i=(await read()).obstacles.findIndex(a=>Math.hypot(a.x-tree.x,a.z-tree.z)<.06)
    for(let n=0;n<22;n++){
      const p=(await read()).stems[i].sort((a,b)=>a.z-b.z)[0]
      if(!p)return
      await aim(p.x,p.z,p.y>.25?.395:.13)
      await click(250)
      await tick(260)
    }
  }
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
  const stamp = words.stamp + ' · ' + execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim()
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
  await open()
  if(plain) {
    if(process.argv.includes('--smoke')){
      for(let i=1;i<=5;i++) await tool(i)
      await tick(200)
      assert.equal(await page.locator('#tool b').textContent(),'5')
    }else{
      const events=JSON.parse(await readFile(root+'screens/'+tapeName+'-inputs-'+width+'.json','utf8'))
      for(const [command,...args] of events) await input(command,...args)
      if(!loop&&!pull&&!labour)assert.match(await page.locator('#count').textContent(),direct?/39\.6 m/:/44\.[34] m/)
      if(!direct&&!survey&&!loop)assert.equal(await page.locator('#tool b').textContent(),'4')
      if(!direct&&!survey&&!loop&&!pull)assert.equal(await page.locator('#tool span').textContent(),words.tool.hands)
      console.log('replayed',events.length)
    }
  }else if(finish){
    await tool(4)
    await page.evaluate(()=>window.above={x:0,z:3.4,height:6.9})
    await tick(120)
    await page.addStyleTag({content:'body > div {visibility:hidden}'})
    await snap('diagonal')
    await page.addStyleTag({content:'body > div {visibility:visible}'})
    await page.evaluate(()=>{window.above=null;window.restore=true})
    await tick(120)
    await aim(last.point.x,last.point.z,-tuning.firmDepth)
    for(let i=0;i<Math.round(last.angle/tuning.turn);i++)await input('key','KeyQ')
    await tick(150)
    await snap('last')
    const state=await read()
    console.log('last',state.x,state.z,state.point,state.offer?.reason,state.angle,state.held)
    await click()
    await tick(970)
    assert.equal((await read()).phase,'cart')
    await snap('cart')
    await tick(3000)
    assert.equal((await read()).phase,'summary')
    assert.equal((await read()).coins,tuning.fee)
    assert.ok(await page.locator('section').isVisible())
    await snap('summary')
    await page.locator('button').click()
    await page.waitForURL(/site-43/)
    await page.getByText(stamp,{exact:true}).waitFor({timeout:90000})
    assert.equal((await read()).accepted,false)
    console.log('restart',page.url())
  }else{
    const check=async(test,label)=>{
      const p=await read()
      if(!test(p))console.log('failed',label,p.x,p.z,p.target,p.point,p.offer?.reason,p.nodes,p.poles,p.loose.length)
      assert.ok(test(p),label)
      console.log('passed',label)
      return p
    }
    const teach=page.locator('#teach')
    const taught=async line=>{assert.ok(await teach.isVisible());assert.equal(await teach.textContent(),line)}
    await taught(words.teach)
    await snap('tablet')
    await click()
    await check(p=>p.accepted,'take contract')
    await taught(words.supply)
    await aim(-1.42,-1.15,.23)
    await snap('bundle')
    await click()
    await check(p=>p.poles>0,'poles')
    const label=page.locator('#stretch')
    await check(p=>!p.nodes.length,'unstarted')
    await taught(words.first)
    assert.ok(!await label.isVisible())
    await snap('before')
    await aim(-5,-2.5)
    assert.ok(!await label.isVisible())
    await click()
    await check(p=>!p.nodes.length&&p.poles===tuning.bundle,'wrong start')
    assert.equal(await label.textContent(),words.reason.start)
    await snap('wrong-start')
    await tick(tuning.gateCueMs)
    assert.ok(!await label.isVisible())
    await go(-1,-2)
    await aim(0,0,1.5)
    await snap('marker')
    await click()
    await check(p=>p.nodes.length===1&&p.nodes[0].z===0,'gate')
    await taught(words.next)
    async function reject(x,z,reason){
      await go(x,z,2.7)
      const s=await aim(x,z)
      assert.ok(s.inReach,reason+' in reach')
      assert.ok((await label.textContent()).includes(words.reason[reason]),reason+' '+await label.textContent())
      await snap(reason)
      await click()
      await check(p=>p.poles===s.poles&&p.nodes.length===s.nodes.length,reason)
    }
    async function plant(x,z,name){
      await go(x,z,2.7)
      await aim(x,z)
      await snap(name)
      await click()
      return check(s=>Math.hypot(s.nodes.at(-1).x-x,s.nodes.at(-1).z-z)<.04,name)
    }
    if(brushTrial){
      const {checkBrush}=await import('./check-brush.mjs')
      await checkBrush({go,check,read,aim,tool,input,click,tick,snap,quarterTurns,look})
    }else if(removal){
      const {removePlants}=await import('./check-removal.mjs')
      await removePlants({page,go,check,read,aim,tool,input,click,tick,snap,quarterTurns})
    }else if(clearing){
      const {clearPlants}=await import('./check-clearing.mjs')
      await clearPlants({go,check,read,aim,tool,input,click,tick,snap,quarterTurns})
    }else if(labour){
      const {actions}=await import('./actions.mjs')
      await actions({go,look,check,read,aim,tool,input,click,tick,snap,quarterTurns})
    }else if(pull){
      const held=tuning.bundle-3
      const second=await plant(-3.25,5.5,'second')
      await tick(80)
      await taught(words.teachPull)
      await snap('teach-pull')
      const third=await plant(-5.5,11,'third')
      const [gate,b,c]=third.nodes
      assert.ok(!await teach.isVisible())
      await go(-6.5,8.15)
      const aimPole=async(p,id,locked=false)=>{
        await aim(p.x,p.z,1.54)
        const hit=await check(s=>s.target?.kind==='pole'&&s.target.index===id&&s.inReach&&!s.anchor,'pole '+id)
        await input('poleCue',locked?words.locked:words.remove,held)
        assert.equal(hit.mark.lift>0,!locked)
        await tick(100)
        const next=await read()
        assert.notEqual(next.mark.flag,hit.mark.flag)
        assert.equal(next.target.index,id)
      }
      await aimPole(c,2)
      await snap('marked')
      await click()
      const back=await check(s=>s.poles===held+1&&!s.piles.length&&s.nodes.length===2,'last returned')
      assert.deepEqual(back.nodes,second.nodes)
      await input('progress',await page.locator('#count').textContent())
      await go(-7.1,10.3)
      const cord=await aim(-4.8,8.95)
      assert.deepEqual(cord.anchor,b)
      assert.ok(await label.isVisible())
      await snap('rewound')
      await click()
      const replaced=await check(s=>s.poles===held&&s.nodes.length===3,'replant last')
      await go(-2.4,2.95)
      await aim(replaced.nodes[2].x,replaced.nodes[2].z,.3)
      await check(s=>!s.mark&&s.target?.kind!=='pole'&&s.anchor,'distant pole leaves preview')
      await aimPole(b,1)
      await click()
      const gap=await check(s=>s.missing===1&&s.poles===held+1&&!s.spans.length,'interior open')
      assert.deepEqual(gap.nodes[2],replaced.nodes[2])
      await input('progress',await page.locator('#count').textContent())
      const repair=await aim(-3.1,5.4)
      assert.deepEqual(repair.anchor,gate)
      await snap('repair')
      await click()
      const fixed=await check(s=>s.missing===-1&&s.spans.length===2&&s.poles===held,'interior repaired')
      assert.deepEqual(fixed.nodes[2],replaced.nodes[2])
      await tool(2)
      await tick(100)
      await aim(-1.4,2)
      await click(500)
      await tool(4)
      await tick(80)
      const pile=(await read()).piles[0]
      await go(pile.x,pile.z-1.25)
      await aim(pile.x,pile.z,.16)
      await click()
      await check(s=>s.poles===held,'bundle after digging')
      await go(-2.4,2.95)
      await aimPole(fixed.nodes[1],1,true)
      await click(Math.round(tuning.refusalMs/12))
      const refused=await check(s=>s.mark.lift===0&&s.mark.tilt>.05&&s.poles===held,'locked shake')
      assert.deepEqual(refused.nodes,fixed.nodes)
      await input('poleCue',words.locked,held)
      await snap('locked-shake')
      await tick(tuning.refusalMs)
      await check(s=>s.mark.tilt===0&&s.mark.lift===0&&s.missing===-1&&s.spans.length===2,'locked stays')
      await snap('locked-still')
    }else if(loop){
      for(const [x,z] of [[0,6],[0,11],[-2.5,14.5],[-6,15.5],[-9.5,14]])await plant(x,z,'curl'+z)
      await reject(-14,11,'site')
      for(const [x,z] of [[-11.5,10.5],[-10.9,6.5],[-7.9,3.5],[-3.9,3.2]])await plant(x,z,'curl'+z)
      await reject(-.2,4,'cross')
      await tool(1)
      const {obstacles}=await read()
      const tuft=obstacles[56],tree=obstacles[52],bush=obstacles[0]
      async function approach(a,name){
        await go(a.x,a.z-1.4)
        const p=await read()
        await walk(a.x-p.x,0)
        await look(0,.8)
        await walk(0,1.64)
        const q=await read()
        console.log(name,'separation',a.z-q.z,'lateral',a.x-q.x)
        const current=q.obstacles.find(p=>p.x===a.x&&p.z===a.z)
        const gap=Math.min(...colliders(current).map(c=>Math.hypot(q.x-c.x,q.z-c.z)-c.radius-tuning.playerRadius))
        assert.ok(gap>=-1e-7 && gap<.035 && q.z<a.z,name)
        await snap(name)
      }
      await go(tuft.x,tuft.z-1.4)
      await walk(0,2.3)
      await check(p=>p.z>tuft.z+.45,'through tuft')
      await go(tree.x,tree.z-1.4)
      await approach(tree,'shrub')
      await clearTree(tree)
      await check(p=>p.stumps.length&&p.brush.length,'stump and brush')
      await approach(tree,'post')
      await go(tree.x-1.15,tree.z+.5)
      await walk(2.4,0)
      await check(p=>p.x>tree.x+.7&&p.z>tree.z+.32,'through fallen brush')
      await approach(bush,'bush')
    }else if(direct){
      await reject(0,1,'short')
      await go(-1,-2)
      await look(.025,.003)
      await snap('banner')
      await aim(0,18)
      await snap('distant')
      assert.ok((await label.textContent()).includes(words.closer))
      await click()
      await check(p=>p.nodes.length===1,'distant endpoint')
      for(const [z,name] of [[4,'four'],[10.01,'taut'],[11.5,'past']]){
        await go(z===4?-2.1:1.8,z===4?5.9:12)
        await aim(0,z)
        await snap(name)
        assert.equal(await label.textContent(),words.preview(Math.min(z,10)))
        if(name==='taut'){
          // The site has no shadow maps. Exercise the overlay in dim light
          // without changing the time of day or any shipped game setting.
          await page.evaluate(()=>window.testLight.intensity=.32)
          await tick(80)
          await snap('shade')
          await page.evaluate(()=>window.testLight.intensity=1)
          await tick(80)
        }
      }
      await go(0,14.25,.3)
      const past=await aim(0,16)
      assert.ok(Math.hypot(past.x-past.point.x,past.z-past.point.z,past.eye)<tuning.reach && !past.inReach)
      await snap('overshot')
      await click()
      await check(p=>p.nodes.length===1,'clamp behind player')
      await go(-1.7,6.5)
      for(const z of [7.45,14.87,24.8,32,tuning.gateDistance]){
        if(z===24.8){
          await go(-5.3,20)
          await aim(0,24.8)
          await snap('woods')
          await go(-2.5,25.4)
          await aim(0,25.7)
          await snap('taut-woods')
          await click()
          const p=await check(p=>p.nodes.length===4,'plant at limit')
          const [a,b]=p.nodes.slice(-2)
          assert.ok(Math.abs(Math.hypot(b.x-a.x,b.z-a.z)-10)<1e-7)
          continue
        }
        await plant(0,z,'direct'+z)
      }
      await check(p=>p.closed,'through woods')
      await tool(2)
      await go(-1.3,tuning.gateDistance+1.7)
      await look(Math.PI-.07,.18)
      await snap('north')
    }else{
    await plant(-3.85,6,'legal')
    await tool(2)
    await tick(100)
    await tool(4)
    const bundle=(await read()).piles[0]
    await aim(-3.85,6,.9)
    await snap('pull')
    await click()
    await check(p=>p.nodes.length===1&&p.poles===1,'pulled')
    await aim(-4,6)
    await click()
    await check(p=>p.nodes.length===2&&!p.poles,'replanted')
    await go(bundle.x,bundle.z-1)
    await aim(bundle.x,bundle.z,.16)
    await click()
    await check(p=>p.poles>0,'retrieved poles')
    await reject(-8,5,'sharp')
    await plant(-8,12,'bend')
    await quarterTurns('poles',true)
    await plant(-8,20,'middle')
    await go(-6.3,22)
    await look(-2.93,.08)
    await snap('flags')
    await plant(-8,27,'out')
    await plant(-4,33.3,'last-turn')
    await plant(0,tuning.gateDistance,'close')
    await check(p=>p.closed,'around woods')
    await tool(2)
    await go(-7.9,18)
    await look(Math.PI,.3)
    await snap('furrows')
    await go(-1.2,-.5)
    await look(.06,.08)
    await snap('south')
    await go(-3,-3)
    if(!survey){
    if(cameraTest){
      // Reproduce the original failure from the starting stance, then
      // make sure a deep dip cannot take the pitch through vertical.
      await tool(2)
      await look(0,1.15)
      await input('down')
      for(let i=0;i<30;i++) await tick(40)
      await snap('outside')
      await input('up')
      await tick(600)
      for(const yaw of [0,Math.PI/2,-Math.PI/2]){
        await look(yaw,0.01)
        await input('view','repro',yaw,0.01)
        await snap(yaw===0?'forward':yaw>0?'right':'left')
      }
      await look(0,tuning.maxPitch)
      await input('down')
      await tick(77)
      await input('view','pitch limit',0,tuning.maxPitch)
      await input('up')
      await tick(500)
      await input('view','after dip',0,tuning.maxPitch)
    }
    const {plants,b,block}=await read()
    await tool(1)
    await stand(plants[0].x,plants[0].z-1.16)
    for(const s of (await read()).stems[0]){
      await aim(s.x,s.z,0.08)
      await input('down')
      await tick(130)
      await snap('slice-wind')
      await tick(110)
      await snap('slice-hit')
      await input('up')
      await tick(103)
      await snap('slice-back')
      await tick(117)
    }
    await check(p=>p.plants.length===plants.length-1,'clear')
    if(cameraTest) await stand(-1.2,0.58)
    await quarterTurns('billhook',true)
    await tool(4)
    const brush=(await read()).brush[0]
    await focus(brush,.85)
    await click()
    await check(p=>p.arm>0,'gather')
    await look(1.3,.35)
    await click()
    await check(p=>!p.arm,'discard')
    await tool(2)
    await stand(.24,.55)
    const origin=await aim(-1.2,.55)
    await input('down')
    await tick(230)
    await input('up')
    const flight=await check(p=>p.flights.length>0,'load')
    const landing=flight.flights[0]
    console.log('throw',origin.point,landing)
    assert.ok(Math.abs(Math.hypot(landing.x-origin.point.x,landing.z-origin.point.z)-5)<.04)
    await tick(96)
    await aim(landing.x,landing.z)
    await tick(362)
    await snap('landing')
    await tick(175)
    await check(p=>p.landed>flight.landed,'landed')
    await snap('landed')
    await stand(-0.6,0.1)
    const at={x:-1.68,z:1.18}
    const s=await read()
    for(const dx of [-0.19,0.19]) for(const dz of [-0.19,0.19]){
      const sight=await aim(at.x+dx,at.z+dz,0)
      await input('down')
      for(let k=0;k<3;k++){
        await aim(at.x+dx,at.z+dz,k?-tuning.firmDepth:0)
        if(k===0 && dx<0 && dz<0){
          await tick(28)
          await snap('blade-wind')
          await tick(94)
          await snap('blade-hit')
          if(cameraTest){
            const centre=(await read()).impact[0]
            assert.ok(Math.hypot(centre.x-sight.point.x,centre.z-sight.point.z)<0.001,'spade footprint at aim')
          }
          await tick(103)
          await snap('blade-back')
          await tick(140)
        }else await tick(365)
      }
      await input('up')
    }
    await tick(500)
    await check(p=>p.bite!==s.bite,'dig')
    await quarterTurns('spade')
    await tool(3)
    await aim(at.x,at.z,-tuning.firmDepth)
    await input('down')
    await tick(Math.round(((await read()).green+0.1)*tuning.meterMs))
    await snap('wide-zone')
    await input('up')
    await tick(140)
    await snap("rammer-hit")
    await tick(250)
    await check(p=>p.firm>20,'ram')
    await tick(500)
    await snap('first-print')
    if(cameraTest){
      const p=await aim(at.x,at.z,-tuning.firmDepth)
      await input('down')
      for(let k=0;k<2;k++){
        await tick(tuning.meterMs+20)
        await tick(tuning.strikeMs+25)
        const centre=(await read()).impact[0]
        assert.ok(Math.hypot(centre.x-p.point.x,centre.z-p.point.z)<0.025,'rammer footprint at aim')
        if(!k) await tick(tuning.ramBeatMs-tuning.strikeMs)
      }
      await input('up')
      await quarterTurns('rammer')
    }
    await tool(5)
    await stand(b.x-2.32,b.z)
    await aim(b.x,b.z,0.85)
    await input('down')
    for(let i=0;i<tuning.chipsPerStone;i++){
      await tick(147)
      await snap(i===tuning.chipsPerStone-1?'mine-wind':'mine-normal-wind')
      await tick(133)
      await snap(i===tuning.chipsPerStone-1?'mine-hit':'mine-normal-hit')
      const strike=await read()
      assert.equal(strike.loose.length,Number(i===5))
      assert.equal(strike.b.hits,(i+1)%6)
      await snap('scar'+(i+1))
      await tick(106)
      await snap(i===tuning.chipsPerStone-1?'mine-lever':'mine-normal-bounce')
      await tick(63)
      await snap(i===tuning.chipsPerStone-1?'mine-back':'mine-normal-back')
      await tick(tuning.pickMs+15-449)
    }
    await input('up')
    await tick(2000)
    const mined=await check(p=>p.loose.length===1,'mine')
    await quarterTurns('pick')
    await tool(4)
    const rock=mined.loose[0]
    await focus(rock,1.1)
    await snap('rough')
    await click(60)
    await snap('bend')
    await tick(91)
    await snap('heave')
    await tick(180)
    await snap('lift')
    await check(p=>p.held===rock.id,'carry rough stone')
    assert.equal(await page.locator('#teach').textContent(),words.split)
    await quarterTurns('long-block')
    await snap('long-block')
    await tool(6)
    await tick(40)
    assert.equal(await page.locator('#tool b').textContent(),'4')
    await focus({...block,x:block.x-.66,z:block.z-.16,y:tuning.blockHeight},1.5)
    await snap('empty')
    await click(380)
    await check(p=>p.block.load===rock.id,'load')
    await aim(block.x,block.z,tuning.blockHeight+rock.height/2)
    await snap('loaded')
    await aim(block.x,block.z,tuning.blockHeight+.35)
    await input('down')
    await tick(145)
    await snap('hammer')
    await tick(108)
    await snap('hammer-hit')
    await tick(105)
    await snap('hammer-back')
    await tick(107)
    await input('up')
    await tick(100)
    await check(p=>!!p.block.crack&&p.block.hits===0&&!p.loose.length,'first blow')
    await input('down')
    const seams=Math.round(rock.height/tuning.bedRise)-1
    for(let i=0;i<seams;i++){
      if(i)await tick(475)
      await tick(475)
      await check(p=>p.loose.length===i+1+Number(i+1===seams),'layer '+(i+1))
    }
    await input('up')
    await tick(2200)
    const split=await check(p=>[4,5,6].includes(p.loose.length)&&p.block.load===null,'split')
    await quarterTurns('hammer')
    await stand(block.x+0.65,block.z-2.25)
    await aim(block.x,block.z,0.3)
    await snap('slabs')
    await go(block.x+.16,block.z-1.6)
    await aim(block.x,block.z+.15,.26)
    await snap('quarry-split')
    await focus({...block,x:block.x-.66,z:block.z-.16,y:tuning.blockHeight},1.5)
    await click(400)
    await check(p=>p.block.carried,'lift block')
    await go(5.1,-1.55)
    await snap('carried')
    await aim(5.1,-.55)
    await click(250)
    await check(p=>!p.block.carried && p.block.z<block.z-3,'set block')
    // Two of the six pieces land on earlier layers. Take a top piece.
    const slab=split.loose.reduce((a,b)=>a.y>b.y?a:b)
    await go(slab.x-.7,slab.z-.85)
    await aim(slab.x,slab.z,slab.y)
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
    await focus({...site,x:site.x-.66,z:site.z-.16,y:tuning.blockHeight},1.35)
    await click()
    await check(p=>p.block.load===slab.id,'load slab')
    await input('down')
    await tick(465)
    await tick(355)
    await input('up')
    await tick(1400)
    await check(p=>p.block.load===null && p.loose.length===split.loose.length+1,'cut slab')
    await snap('cut')
    await tick(500)
    await snap('settled')
    await quarterTurns('hands')
    // Work a woody shrub and an embedded rock along the first diagonal.
    const tree={x:-4.903,z:6.089}
    await tool(1)
    await focus(tree,1.95)
    await clearTree(tree)
    const stump=await check(p=>p.stumps.some(a=>Math.abs(a.x-tree.x)<.05),'stump')
    const cuttings=stump.brush.find(a=>Math.abs(a.x-tree.x)<.5&&Math.abs(a.z-tree.z)<1)
    await tool(4)
    await focus(cuttings,.8)
    await click()
    await check(p=>p.arm>0,'woody brush')
    await look(Math.PI/2,.4)
    await click()
    async function excavate(x,z){
      await tool(2)
      await stand(x,z-1.3)
      for(const [dx,dz] of [[-.2,-.23],[.2,-.23],[-.2,.23],[.2,.23]]){
        await aim(x+dx,z+dz,-.06)
        await input('down')
        for(let i=0;i<3;i++) await tick(372)
        await input('up')
        await tick(420)
        if(x===-1.418 && dx===-.2 && dz===-.23){
          // Keep the reticle off the face so both frames show the mineral without the aim tint.
          await aim(x-.48,z,-.04)
          const half=await check(p=>p.stone.kind==='exposed'&&p.buried[0].exposure>0,'partly uncovered')
          console.log('part',half.stone,half.buried[0])
          await snap('half')
        }
      }
    }
    await excavate(tree.x,tree.z)
    const after=await read()
    console.log('roots',after.stumps.map(a=>[a.x,a.free,a.pull]))
    await tool(4)
    await focus({...tree,y:.12},1)
    await snap('roots')
    await click()
    await check(p=>p.arm>0&&!p.stumps.some(a=>Math.abs(a.x-tree.x)<.05),'pull roots')
    await look(Math.PI/2,.4)
    await click()
    await tool(1)
    const branches=(await read()).stems.find(a=>a.some(p=>Math.hypot(p.x+1.626,p.z-3.68)<.4))
    for(const stem of branches){
      await focus({...stem,y:.13},.65)
      await input('down')
      await tick(288)
      await input('up')
      await tick(250)
    }
    await check(p=>!p.plants.some(a=>Math.abs(a.x+1.625)<.01),'clear over embedded rock')
    await tool(4)
    for(let i=0;i<4;i++){
      const bit=(await read()).brush.find(a=>Math.hypot(a.x+1.418,a.z-3.44)<1.35)
      if(!bit)break
      await focus({...bit,y:.09},.74)
      await click()
      if((await read()).arm){await look(1.55,.2);await click()}
    }
    const before=(await read()).stone
    await excavate(-1.418,3.442)
    for(const dx of [-.44,.44,0,-.29,.29]){
      if((await read()).loose.some(a=>a.id===0))break
      await aim(-1.418+dx,3.44+Math.sign(dx)*.12,-.08)
      await input('down')
      for(let i=0;i<4;i++)await tick(374)
      await input('up')
      await tick(420)
    }
    await aim(-1.418-.48,3.442,-.04)
    await tick(440)
    await snap('freed')
    await tick(1400)
    const exposed=await check(p=>p.loose.some(a=>a.id===0),'unearth')
    console.log('freed',before,exposed.stone)
    assert.equal(before.mesh,exposed.stone.mesh)
    assert.equal(before.vertices,exposed.stone.vertices)
    assert.ok(Math.abs(before.y-exposed.stone.y)<.002)
    await tool(4)
    await focus(exposed.loose.find(a=>a.id===0),.85)
    await click()
    await check(p=>p.held===0,'lift uncovered stone')
    await look(Math.PI/2,.16)
    await click()
    await tick(1500)
    await check(p=>p.held===null,'toss')
    // A patch in the clear part of the detour is wider than the head.
    await tool(2)
    await go(-6.04,22)
    for(const x of [-8.72,-8,-7.28])for(const z of [21.15,21.7,22.3,22.85]){
      await aim(x,z)
      await input('down')
      await tick(360)
      await aim(x,z,-.14)
      await tick(360)
      await aim(x,z,-.2)
      await tick(360)
      await input('up')
      await tick(370)
    }
    await tick(4800)
    await tool(3)
    await aim(-8,22,-.2)
    await snap('print-before')
    const prior=await read()
    await input('down')
    await tick(Math.round((prior.green+.14)*tuning.meterMs))
    await input('up')
    await tick(720)
    const stamped=await read()
    console.log('print samples',stamped.firm-prior.firm)
    assert.ok(stamped.firm-prior.firm>300)
    await tool(4)
    await tick(400)
    await snap('print')
    }
    }
  }
  if(!plain&&!finish)await input('progress',await page.locator('#count').textContent())
  await writeFile(file,JSON.stringify(tape))
  assert.deepEqual(errors,[])
  console.log('PASS',width,height,stamp)
} finally {
  await browser.close()
  server.close()
}
