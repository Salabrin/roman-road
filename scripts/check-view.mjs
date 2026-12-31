import { execFileSync } from 'node:child_process'
import { start } from '../src/rules/road.ts'
import { tuning } from '../src/tuning.ts'
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import { extname } from 'node:path'
import assert from 'node:assert/strict'

const server = createServer(async (req, res) => {
  if (req.url === '/') {
    res.setHeader('Content-Type', 'text/html')
    res.end('<style>*{margin:0;border:0}</style><link rel="icon" href="data:,"><iframe width="100%" height="100%" sandbox="allow-scripts" src="/stage/index.html"></iframe>')
    return
  }
  try {
    assert(/^\/stage\/[\w./-]+$/.test(req.url) && !req.url.includes('..'))
    const file = await readFile('dist/' + req.url.slice(7))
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
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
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
  const folder = speed ? 'artifacts/fix8/speed/' : 'artifacts/fix8/screens/'
  await mkdir(folder, { recursive: true })
  const shot = name => page.screenshot({ path: folder + name + '.png' })
  const mouse = page.mouse
  const keyboard = page.keyboard
  const key = code => keyboard.press(code)
  const advance = ms => page.clock.fastForward(ms)
  async function pair(name) {
    for (const [width, height] of [[1920, 1080], [1280, 720]]) {
      await page.setViewportSize({ width, height })
      await wait(55)
      await advance(20)
      await shot(name + '-' + width)
    }
  }

  // Exercise right-drag looking in an opaque frame without pointer lock.
  // Observe Web Audio at the browser boundary, including whether it
  // actually runs after the user gesture. Do not change the graph.
  await page.addInitScript(() => {
    window.tones = []
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (...args) {
      window.tones.push({ type: this.type, state: this.context.state })
      return start.apply(this, args)
    }
  })
  await page.goto(host)
  const frame = page.frameLocator('iframe')
  await frame.locator('#look').getByText(/Hold right/).waitFor()
  await frame.locator('canvas').hover()
  await frame.locator('small').filter({ hasText: 'Stage 1 · 10' }).waitFor()
  await mouse.click(640, 360)
  await wait(450)
  await mouse.down({ button: 'right' })
  await mouse.move(640, 505)
  await mouse.up({ button: 'right' })
  await keyboard.down('KeyW')
  await frame.locator('#aim.active').waitFor()
  await keyboard.up('KeyW')
  await wait(90)
  await shot('drag')
  await frame.locator('#aim.active').waitFor()
  await mouse.click(640, 505)
  await frame.locator('#aim.active').waitFor({ state: 'hidden' })
  console.log('Frame: right drag and cut passed')

  // Browser clock controls when input is sampled. No writes to the game.
  const epoch = new Date('2026-01-01T12:00:00Z')
  await page.clock.install({ time: epoch })
  await page.goto(host + '/stage/index.html')
  const hint = page.locator('#hint')
  const active = page.locator('#aim.active')
  const count = page.locator('#count')
  const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
  await page.locator('small').filter({ hasText: 'Stage 1 · 10' }).waitFor()
  assert.equal(await page.title(), 'Roman Road · One tile at a time')
  assert.equal(await page.locator('small').innerText(), 'Stage 1 · 10 · ' + commit)
  await wait(450)
  await page.clock.pauseAt(new Date(epoch.getTime() + 30000))
  await pair('start')
  assert.deepEqual(await page.evaluate(() => window.tones), [])
  await mouse.click(640, 360)
  await page.waitForFunction(() => !!document.pointerLockElement, undefined, { polling: 50 })
  await advance(40)
  console.log('Title, stamp, pointer lock passed', commit)
  const click = async () => { await mouse.down(); await mouse.up(); await advance(50) }
  const check = async text => assert.match(await hint.innerText(), new RegExp(text, 'i'))
  const layout = start(tuning.seed)
  let x = 0, z = -2.7, facing = 0
  async function look(yaw, pitch) {
    facing = Math.round(yaw / tuning.sensitivity) * tuning.sensitivity
    await mouse.move(640 + Math.round(yaw / tuning.sensitivity), 360 + Math.round((pitch - 0.31) / tuning.sensitivity))
    await advance(32)
    await advance(20)
  }
  async function walk(dx, dz) {
    // A held sweep can face a few pixels off axis. Account for that
    // angle so the predicted standing position stays accurate on long walks.
    const distance = dx || dz
    const ms = Math.round(1000 * Math.abs(distance) / tuning.speed)
    if (ms < 18) return
    const code = dx ? dx > 0 ? 'KeyD' : 'KeyA' : dz > 0 ? 'KeyW' : 'KeyS'
    await keyboard.down(code)
    const steps = Math.ceil(ms / 95)
    for (let i = 0; i < steps; i++)
      await advance(Math.floor(ms * (i + 1) / steps) - Math.floor(ms * i / steps))
    await keyboard.up(code)
    const delta = Math.sign(distance) * ms * tuning.speed / 1000
    x += delta * (dx ? Math.cos(facing) : Math.sin(facing))
    z += delta * (dx ? -Math.sin(facing) : Math.cos(facing))
  }
  async function stand(px, pz) {
    await look(0, 0.95)
    if (Math.abs(pz - z) > 0.1 && Math.abs(x) > 2.85) await walk(-x, 0)
    await walk(0, pz - z)
    await walk(px - x, 0)
  }
  async function aim(px, pz, y = 0, required = true) {
    const dx = px - x, dz = pz - z
    await look(Math.atan2(dx, dz), Math.atan2(tuning.eye - y, Math.hypot(dx, dz)))
    if (required) assert.equal(await active.count(), 1, JSON.stringify({ x, z, px, pz, y, hint: await hint.innerText() }))
  }
  // Inspect the rendered PNG rather than reading any engine or game state.
  async function bedFrame(name) {
    const bytes = await shot(name)
    const pixels = await page.evaluate(async encoded => {
      const image = await createImageBitmap(new Blob([Uint8Array.from(atob(encoded), c => c.charCodeAt(0))]))
      const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true })
      ctx.drawImage(image, 0, 0)
      image.close()
      // Interior of the aimed bed, clear of the grassy verge on the left.
      const data = ctx.getImageData(460, 160, 530, 360).data
      let green = 0
      for (let i = 0; i < data.length; i += 4) {
        // Exclude the center of the crosshair.
        const x = 460 + i / 4 % 530, y = 160 + Math.floor(i / 4 / 530)
        if (Math.abs(x - 640) <= 10 && Math.abs(y - 360) <= 10) continue
        if (data[i + 1] > data[i] + 5 && data[i + 1] > data[i + 2]) green++
      }
      return { green, red: data[4 * ((305 - 160) * 530 + 811 - 460)] }
    }, bytes.toString('base64'))
    assert.equal(pixels.green, 0, name + ' green pixels in bed')
    return pixels.red
  }
  const carried = page.locator('#tool').filter({ hasText: 'Hands · Stone' })
  const tones = type => page.evaluate(type => window.tones.filter(t => t.type === type).length, type)
  const quiet = async () => assert.equal(await hint.isVisible(), false)
  async function mine(b, count, hits = count * tuning.chipsPerStone) {
    const initial = await tones('triangle')
    await key('Digit5')
    await stand(b.x - Math.sign(b.x) * 2.24, b.z)
    await aim(b.x, b.z, 0.35)
    await check('mine')
    await mouse.down()
    for (let i = 0; i < hits; i++) {
      await advance(tuning.pickContactMs)
      if (i === hits - 1) await mouse.up()
      await advance(tuning.pickMs - tuning.pickContactMs)
    }
    await advance(2400)
    assert.equal(await tones('triangle'), initial + hits, 'held pick ' + b.first)
  }
  async function roadside(b, name) {
    await key('Digit5')
    await stand(b.x - Math.sign(b.x) * 5.8, b.z)
    await look(Math.sign(b.x) * Math.PI / 2, 0.22)
    await advance(200)
    await pair(name)
  }
  const b = layout.boulders[0]
  let mined = 0
  async function liftAt(px, pz, y) {
    await key('Digit4')
    await stand(Math.max(-4.9, Math.min(4.9, px)), pz - 0.84)
    await aim(px, pz, y)
    await check('lift')
    await click()
    assert.equal(await carried.count(), 1)
  }
  async function setDown(px, pz, y = 0) {
    await stand(px, pz - 0.84)
    await aim(px, pz, y)
    await check('set down')
    await click()
    assert.equal(await carried.count(), 0)
    await advance(1650)
  }
  async function quarry() {
    // Observed resting centres, picked up one at a time on seed 42.
    const [px, pz, y] = [[4.98,9.37,.18],[4.48,17.08,.18],[4.83,9.80,.18],
      [5.11,16.67,.18],[5.58,10.74,.34],[3.77,19.11,.18]][mined++]
    await mine(b, 1, tuning.chipsPerStone - Number(mined === 2))
    await liftAt(px, pz, y)
    console.log('Carrying', mined)
  }
  async function lay(id, i, refuse = false) {
    const px = (i % 3 - 1) * 1.6, pz = id * tuning.length + (i < 3 ? 0.9 : 2.7)
    await stand(px, pz - 0.97)
    await aim(px, pz, refuse ? 0 : -0.395, !refuse)
    if (refuse) await quiet()
    else await check('empty slot')
    await click()
    assert.equal(await carried.count(), refuse ? 1 : 0)
    if (refuse) {
      await advance(95)
      await quiet()
      await pair('refuse-place')
    }
  }
  async function scoop(px, pz, refuse = false) {
    await key('Digit2')
    await stand(px, pz - 0.84)
    await aim(px, pz, refuse ? 0.26 : -0.13, !refuse)
    await click()
    if (refuse) {
      await advance(285)
      await quiet()
      await pair('refuse-plant')
    }
    await advance(tuning.strokeMs + 40)
  }
  async function blow(px, pz, mode = 'green', y = -0.36) {
    await key('Digit3')
    await stand(px, pz - 0.8)
    await aim(px, pz, y, mode !== 'knock')
    const before = await tones('triangle')
    const knocks = await tones('square')
    if (mode === 'knock') await quiet()
    const scan = mode === 'auto'
    const red = scan && await bedFrame('before')
    await mouse.down()
    await advance(40)
    assert.equal(await page.locator('#meter').isVisible(), true)
    const current = await page.locator('#meter i').evaluate(el => parseFloat(el.style.left) / 100)
    if (mode === 'green' || mode === 'hard') {
      await advance(Math.round((current + tuning.zoneWidth / 2) * tuning.meterMs) - 40)
    }
    if (scan) await advance(tuning.meterMs - 40)
    else await mouse.up()
    if (scan || mode === 'second') {
      for (let i = 0; i < 14; i++) {
        await advance(40)
        await bedFrame(mode + '-' + i)
        if (scan && i === 8) await pair('ordinary')
      }
    } else {
      await advance(mode === 'green' || mode === 'hard' ? tuning.fastStrikeMs : tuning.strikeMs)
      if (mode === 'knock') {
        await advance(115)
        await quiet()
        await pair('refuse-stone')
      }
      if (mode === 'hard') await pair('hard')
    }
    if (scan) {
      await advance(2200)
      assert.equal(await page.locator('#meter').isVisible(), false)
      assert.equal(await tones('triangle'), before + 1)
      await mouse.up()
      assert.ok(await bedFrame('after') < red)
    }
    await advance(650)
    assert.equal(await tones('triangle'), before + Number(mode !== 'knock'))
    assert.equal(await tones('square'), knocks + Number(mode === 'knock'))
  }
  async function cut(id) {
    await key('Digit1')
    for (const [i, plant] of layout.tiles[id].plants.entries()) {
      const pz = id * tuning.length + plant.z
      await stand(plant.x, pz - 0.85)
      await aim(plant.x, pz, plant.size * 0.24)
      for (let j = 0; j < plant.cuts; j++) {
        await click()
        if (!id && !i && !j) await pair('clear')
      }
    }
    await notice(id, 'Cleared')
  }
  async function notice(id, word) {
    assert.equal(await page.locator('#notice').isVisible(), !id)
    if (!id) {
      assert.match(await page.locator('#notice').innerText(), new RegExp(word))
      await pair('finish-' + word)
    }
  }
  async function overview(name, z = -0.92) {
    await stand(0, z)
    await look(0, 0.75)
    await advance(520)
    await pair(name)
  }
  async function across() {
    await cut(0)
    await cut(1)
    const line = tuning.length
    async function inspect(name) {
      await stand(0, line - 0.01)
      await look(0, 1.55)
      await pair(name + '-above')
      // Two small areas of soil, on opposite sides of the posts and
      // clear of the tool, mark, and newly exposed stone.
      const reds = await page.evaluate(async encoded => {
        const image = await createImageBitmap(new Blob([Uint8Array.from(atob(encoded), c => c.charCodeAt(0))]))
        const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true })
        ctx.drawImage(image, 0, 0)
        image.close()
        return [230, 490].map(y => {
          const pixels = ctx.getImageData(692, y - 8, 16, 16).data
          return pixels.filter((_, i) => i % 4 === 0).reduce((a, b) => a + b, 0) / 256
        })
      }, (await page.screenshot()).toString('base64'))
      assert.ok(reds.every(r => name === 'hollow' ? r > 100 : r < 90), name + ' on both sides ' + reds)
      console.log(name, reds)
      await stand(-2.98, line)
      await look(Math.PI / 2, 0.60)
      await pair(name + '-standing')
    }
    await scoop(0, line - 0.04)
    await inspect('hollow')
    await blow(0, line - 0.04, 'green')
    await inspect('pressed')
    // Work each corner from inside the strip and aim past both edges.
    const end = tuning.length * tuning.tiles
    for (const far of [false, true]) {
      if (far) await cut(tuning.tiles - 1)
      const z = far ? end - 0.13 : 0.13
      for (const sign of [-1, 1]) {
        const x = sign * (tuning.width / 2 - 0.12)
        await stand(x, z + (far ? -0.82 : 0.82))
        await key('Digit2')
        await aim(x, z)
        await click()
        await advance(800)
        await key('Digit3')
        await aim(x, z, -0.38)
        const hits = await tones('triangle')
        await click()
        await advance(450)
        await advance(450)
        assert.equal(await tones('triangle'), hits + 1)
        await pair((far ? 'end' : 'start') + (sign < 0 ? '-left' : '-right'))
        for (const [px, pz] of [[x + sign * 0.55, z], [x, z + (far ? 0.55 : -0.55)]]) {
          await aim(px, pz, 0, false)
          assert.equal(await active.count(), 0)
        }
      }
    }
    console.log('Ends and shoulders passed')
  }
  async function mixed() {
    await mouse.wheel(0, 100)
    await wait(60)
    await advance(50)
    await stand(0, -2.6)
    await aim(0, 0.9, 0, false)
    assert.equal(await active.count(), 0)
    await stand(0, -1.8)
    await aim(0, 0.9)
    await check('hold to dig')
    await roadside(b, 'whole')
    await quarry()
    await stand(3.25, -1.8)
    await look(0, 0)
    await check('toss')
    await click()
    await advance(160)
    await shot('airborne')
    await advance(1800)
    await liftAt(3.25, -0.27, 0.2)
    await lay(0, 2, true)
    await blow(1.6, 0.9, 'green', 0)
    await scoop(1.6, 0.55)
    await scoop(1.6, 1.25)
    await key('Digit4')
    await stand(1.6, -0.12)
    await aim(1.6, 0.9, -0.35, false)
    await quiet()
    await click()
    await advance(100)
    assert.equal(await carried.count(), 1)
    await pair('refuse-loose')
    await blow(1.6, 0.9, 'hard')
    await key('Digit4')
    await lay(0, 2)
    await overview('single')
    assert.equal(await page.locator('#jobs li.checked').count(), 0)
    const plant = layout.tiles[0].plants[0]
    await scoop(plant.x, plant.z, true)
    await scoop(1.6, 4.5)
    await stand(4.75, 3.65)
    await look(-Math.PI / 2, 0.47)
    await pair('mixed')
    console.log('Early paving and two mixed states')
    for (let id = 0; id < 2; id++) {
      const base = id * tuning.length
      await cut(id)
      for (const row of [0.9, 2.7]) {
        for (const px of [-1.6, 0, 1.6]) {
          if (row === 0.9 && px === 1.6) continue
          await scoop(px, base + row)
        }
        if (!id && row === 0.9) await overview('trench')
      }
      await notice(id, 'Dug')
      console.log('Dug', id + 1)
      for (const [i, s] of layout.tiles[id].stones.entries()) {
        const at = s.z + base
        if (!id && !i) {
          await advance(tuning.noticeMs)
          await blow(s.x, at, 'knock', -0.16)
        }
        await liftAt(s.x, at, -0.15)
        await setDown(3.21, base + 0.9, i * tuning.stoneHeight)
      }
      await overview('dug-' + id, base - 0.9)
      if (!id) {
        await blow(-1.2, 0.9, 'auto')
        await blow(-1.2, 0.9, 'second')
      } else await blow(-1.2, base + 0.9)
      await blow(id ? 1.2 : 0.58, base + 0.9)
      if (!id) await overview('ram')
      await blow(-1.2, base + 2.7)
      await blow(1.2, base + 2.7)
      await notice(id, 'Rammed')
      console.log('Rammed', id + 1)
    }
    // Aim through a real two-stone pile. Check the same ray hits the
    // nearer loose stone with hands, then the rock when using the pick.
    for (let i = 0; i < 2; i++) {
      await liftAt(3.21, 0.9, (2.5 - i) * tuning.stoneHeight)
      await setDown(2.78, b.z, i * tuning.stoneHeight)
    }
    await stand(1.12, b.z)
    await aim(2.78, b.z, 0.65)
    await check('lift')
    await pair('pile')
    await key('Digit5')
    await advance(240)
    await check('mine')
    await pair('through')
    const prior = await tones('triangle')
    await click()
    await advance(550)
    assert.equal(await tones('triangle'), prior + 1)
    console.log('Pick through pile')
    // This hit counts toward the next stone. Clear the pile before mining.
    for (let i = 0; i < 2; i++) {
      await liftAt(2.78, b.z, (1.5 - i) * tuning.stoneHeight)
      await setDown(3.21, 0.9, (i + 1) * tuning.stoneHeight)
    }
    // Cross-carry the dug stones between the two beds.
    for (let id = 0; id < 2; id++) {
      let n = 0
      for (let i = 0; i < 6; i++) {
        if (!id && i === 2) continue
        if (n < 3) {
          await liftAt(3.21, (1 - id) * tuning.length + 0.9, (2.5 - n) * tuning.stoneHeight)
          n++
        } else await quarry()
        await lay(id, i)
        if (!id && i === 3) await overview('lay')
      }
      await notice(id, 'Paved')
      assert.equal(await count.innerText(), id + 1 + ' / 40 tiles')
      console.log('Paved', id + 1)
    }
    assert.equal(await tones('sine'), 8)
    assert.ok(await page.evaluate(() => window.tones.every(t => t.state === 'running')))
    await stand(0, -2.5)
    await look(0, 0.34)
    await pair('road')
    const half = Math.floor(b.capacity / 2)
    await mine(b, half - mined)
    await roadside(b, 'half')
    await mine(b, b.capacity - half - 1)
    await roadside(b, 'near')
    await mine(b, 1)
    await roadside(b, 'gone')
  }
  try {
    await click()
    assert.equal(await hint.isVisible(), false)
    await pair('reach')
    if (process.argv.includes('--across')) {
      await across()
    } else if (speed) {
      let total = 0
      for (const b of layout.boulders) {
        console.log('Outcrop', b.first, b.capacity)
        await mine(b, b.capacity)
        total += b.capacity
      }
      assert.equal(await page.evaluate(() => window.tones.length), total * tuning.chipsPerStone)
      console.log('Mined every outcrop', layout.boulders.length, total)
      await stand(1.6, -1.6)
      await look(0.16, 0.26)
      await shot('all-mined')
      await page.clock.resume()
      await keyboard.down('KeyW')
      const started = performance.now()
      const timings = await page.evaluate(async () => {
        // Use the document's rendering timeline, independent of the input clock.
        const frame = () => new Promise(resolve =>
          requestAnimationFrame(() => resolve(document.timeline.currentTime)))
        const times = []
        let prev = await frame()
        while (times.length < 300) {
          const now = await frame()
          if (now > prev) times.push(now - prev)
          prev = now
        }
        return times
      })
      console.log('300 distinct frames in wall ms', Math.round(performance.now() - started))
      await keyboard.up('KeyW')
      const sorted = timings.toSorted((a, b) => a - b)
      console.log(total, 'loose, 1280x720, 300 frames, median/p95/max ms', sorted[149], sorted[284], sorted[299])
    } else {
      await mixed()
      await advance(tuning.noticeMs)
      assert.equal(await page.locator('#notice').isVisible(), false)
    }
    await key('Escape')
    await wait(60)
    assert.equal(await page.evaluate(() => !!document.pointerLockElement), false)
    assert.deepEqual(errors, [])
    console.log('Escape passed, no console warnings, errors or external requests')
  } catch (error) {
    console.log(await page.locator('body').innerText())
    await shot('failure')
    throw error
  }
} finally {
  await browser.close()
  server.close()
}
