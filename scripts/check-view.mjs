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
  const folder = speed ? 'artifacts/fix6/speed/' : 'artifacts/fix6/screens/'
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
  await frame.locator('small').filter({ hasText: 'Stage 1 · 08' }).waitFor()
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
  await page.locator('small').filter({ hasText: 'Stage 1 · 08' }).waitFor()
  assert.equal(await page.title(), 'Roman Road · One tile at a time')
  assert.equal(await page.locator('small').innerText(), 'Stage 1 · 08 · ' + commit)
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
    // angle so the predicted standing position stays accurate over 20 tiles.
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
    await walk(px - x, 0)
    await walk(0, pz - z)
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
      const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')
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
  async function heapShot(stage) {
    await advance(600)
    await stand(-1.65, 1.8)
    await look(-Math.PI / 2, 0.51)
    await pair('heap-' + stage)
  }
  const carried = page.locator('#tool').filter({ hasText: 'Hands · Stone' })
  async function notice(step, text) {
    assert.equal(await page.locator('#jobs li.checked').count(), step)
    assert.equal(await page.locator('#notice').isVisible(), true)
    assert.match(await page.locator('#notice').innerText(), text)
    await pair('finish-' + step)
  }
  let zone, mined = 0
  async function toolsOnBed(stage) {
    for (let i = 1; i <= 5; i++) {
      await key('Digit' + i)
      await advance(240)
      await pair(stage + '-' + i)
    }
  }

  async function roadside(b, name) {
    const side = Math.sign(b.x)
    await stand(b.x - side * 2.6, b.z)
    await look(side * 1.20, 0.44)
    await advance(240)
    await pair(name)
  }
  async function mine(b, count, capture = false) {
    const sign = Math.sign(b.x)
    await key('Digit5')
    if (capture) {
      await stand(b.x - sign * 4.6, b.z)
      await aim(b.x, b.z, 0.65, false)
      assert.equal(await active.count(), 0)
      await advance(240)
      await pair('pick-low')
      await roadside(b, 'whole')
    }
    await stand(sign * 4.99, b.z)
    await aim(b.x, b.z, 0.3)
    await check('mine')
    if (capture) await pair('pick-ready')
    const before = await page.evaluate(() => window.tones.length)
    await mouse.down()
    for (let i = 0; i < count * tuning.chipsPerStone; i++) {
      await advance(tuning.pickContactMs)
      if (capture && i === 0) await pair('chips')
      if (capture && i === 1) await pair('crack')
      if (i === count * tuning.chipsPerStone - 1) await mouse.up()
      await advance(tuning.pickMs - tuning.pickContactMs - (capture && i < 2 ? 40 : 0))
    }
    await advance(1900)
    assert.equal(await page.evaluate(() => window.tones.length), before + count * tuning.chipsPerStone)
    if (capture) await roadside(b, 'mined')
    await key('Digit4')
  }
  async function tile(id, clearOnly = false) {
    const base = id * tuning.length
    const { plants, stones } = layout.tiles[id]
    console.log('Tile', id + 1)
    await key('Digit1')
    for (const [i, plant] of plants.entries()) {
      await stand(plant.x, base + plant.z - 0.85)
      await aim(plant.x, base + plant.z, plant.size * 0.24)
      for (let cut = 0; cut < plant.cuts; cut++) {
        assert.equal(await active.count(), 1)
        await click()
        if (!id && !i && !cut) await pair('clear')
      }
    }
    if (!id) await notice(1, /Cleared.*dig/)
    if (id) assert.equal(await page.locator('#notice').isVisible(), false)
    if (clearOnly) return
    console.log('Cleared')
    await mouse.wheel(0, 100)
    await wait(60)
    await advance(40)
    if (!id) {
      for (const px of [-2.35, 2.35]) {
        for (const pz of [0.05, 3.55]) {
          await stand(px, pz < 1 ? 0.45 : 3.15)
          await aim(px, pz)
        }
      }
      const limit = Math.sqrt(tuning.reach ** 2 - tuning.eye ** 2)
      await stand(0, 0)
      await aim(0, limit + 0.12, 0, false)
      assert.equal(await hint.isVisible(), false)
      assert.equal(await active.count(), 0)
      await advance(250)
      await pair('outside')
      await aim(0, limit - 0.12)
      await advance(250)
      await pair('inside')
      await check('hold to dig')
      console.log('Corners and reach passed')
    }
    for (const row of [0.9, 2.7]) {
      const at = base + row
      await stand(-1.6, at - 0.8)
      await aim(-1.6, at)
      await check('hold to dig')
      if (!id && row === 0.9) {
        // Watch one full stroke with the left shoulder in frame.
        await stand(0.52, at)
        await look(-Math.PI / 2, 0.69)
        await mouse.down()
        await mouse.up()
        await advance(150)
        await pair('drive')
        await advance(105)
        await pair('lever')
        await advance(75)
        await pair('lift')
        await advance(20)
        await shot('cast')
        await advance(230)
        await shot('flight')
        await advance(228)
        await shot('landing')
        await advance(100)
        await shot('landed')
        await stand(0, at - 0.8)
        await aim(0, at)
      }
      await mouse.down()
      for (let i = !id && row === 0.9 ? 1 : 0; i < 3; i++) {
        if (i < 2) await walk(1.6, 0)
        else await mouse.up() // releasing during the last stroke still finishes it
        await advance(i < 2 ? 100 : tuning.strokeMs + 100)
      }
      if (!id && row === 0.9) {
        await stand(0, base - 0.6)
        await look(0, 0.83)
        await pair('trench')
        await heapShot('part')
      }
    }
    console.log('Swept')
    if (!id) await heapShot('full')
    await key('Digit4')
    const positions = []
    for (const [i, stone] of stones.entries()) {
      const at = base + stone.z
      await stand(stone.x, at - 0.92)
      await aim(stone.x, at, -0.13)
      await check('lift')
      if (!id && !i) await pair('highlight')
      await click()
      assert.equal(await carried.count(), 1)
      if (!id && i === stones.length - 1) await notice(2, /Dug.*ram/)
      if (!id && !i) {
        await stand(3.25, -1.8)
        await look(0, 0)
        await check('toss')
        await click()
        await advance(160)
        await shot('airborne')
        await advance(1800)
        await aim(3.25, -0.27, 0.2)
        await check('lift')
        await click()
        assert.equal(await carried.count(), 1)
        await stand(0, 0.1)
        await aim(0, 1, -0.36)
        await click()
        await advance(1800)
        await aim(0, 1, -0.12)
        await check('lift')
        await click()
        assert.equal(await carried.count(), 1)
      }
      const px = 3.22, pz = base + (i < 3 ? 0.93 : 2.54)
      const layer = i % 3
      positions.unshift({ px, pz, layer })
      await stand(px, pz - 1.1)
      await aim(px, pz, layer * tuning.stoneHeight)
      if (!id && !i) await pair('carry')
      await click()
      assert.equal(await carried.count(), 0)
      if (!id && i === 1) {
        await advance(100)
        await shot('fall')
      }
      await advance(1550)
    }
    console.log('Piles built')
    await stand(0, base - 0.65)
    await look(0, 0.78)
    if (!id) await toolsOnBed('dug')
    else {
      await tile(2, true)
      await advance(550)
      await stand(-4.98, 6.95)
      await look(Math.PI / 2, 0.52)
      await pair('four-looks')
      await stand(0, -1.65)
      await look(0, 0.47)
      await pair('four-looks-road')
    }
    if (!id) {
      await key('Digit4')
      await stand(1.18, base + 1.8)
      await look(Math.PI / 2, 0.51)
      await pair('stones')
      await stand(3.22, -0.46)
      await aim(3.22, 0.93 - tuning.stoneLength / 2, 0.54)
      await check('lift')
      await click()
      assert.equal(await carried.count(), 1)
      await advance(1500)
      await stand(3.22, -0.15)
      await aim(3.22, 0.93, 0.72)
      await shot('middle-removed')
      await click()
      await advance(1600)
    }
    await key('Digit3')
    const areas = [0.9, 2.7].flatMap(row => [-1.2, 1.2].map(px => ({ px, pz: row + base })))
    for (const [i, p] of areas.entries()) {
      await stand(p.px, p.pz - 0.63)
      await aim(p.px, p.pz, -0.37)
      await check('hold')
      const green = i === 1 || i === 2
      const monitor = !id && !i
      const initial = monitor && await bedFrame('before')
      let partial
      for (let blow = 0; blow < (green ? 1 : 2); blow++) {
        await mouse.down()
        await advance(40)
        assert.equal(await page.locator('#meter').isVisible(), true)
        const current = await page.locator('#meter i').evaluate(el => parseFloat(el.style.left) / 100)
        assert.notEqual(current, zone)
        zone = current
        if (monitor && !blow) {
          await advance(tuning.meterMs - 40)
          assert.equal(await page.locator('#meter').isVisible(), false)
          assert.equal(await page.evaluate(() => window.tones.length), 2)
          await shot('auto-release')
        }
        if (green) {
          const center = Math.round((zone + tuning.zoneWidth / 2) * tuning.meterMs)
          await advance(center - (!id && i === 1 ? 60 : 40))
          if (!id && i === 1) await pair('green')
        }
        if (!monitor || blow) await mouse.up()
        if (monitor) {
          for (let j = 0; j < 14; j++) {
            await advance(40)
            await bedFrame('blow-' + blow + '-' + j)
            if (!blow && j === 8) await pair('impact')
          }
          const red = await bedFrame('after-' + blow)
          assert.equal(await page.evaluate(() => window.tones.filter(t => t.type === 'triangle').length), blow + 1)
          if (!blow) {
            partial = red
            await advance(2000)
            assert.equal(await page.evaluate(() => window.tones.length), 3)
            assert.equal(await page.locator('#meter').isVisible(), false)
            await mouse.up()
            await advance(600)
            assert.equal(await page.evaluate(() => window.tones.length), 3)
          }
          else assert.ok(red < partial && partial < initial)
        } else {
          await advance(green ? tuning.fastStrikeMs : tuning.strikeMs)
          if (!id && i === 1) await pair('hard')
          if (!id && i === areas.length - 1 && blow === 1) {
            await advance(100)
            await notice(3, /Rammed.*lay/)
          }
          await advance((green ? tuning.fastBeatMs : tuning.ramBeatMs) + 20)
        }
        assert.equal(await page.locator('#meter').isVisible(), false)
      }
      if (!id && i === 1) {
        await stand(0, base - 0.6)
        await look(0, 0.82)
        await pair('ram')
        await toolsOnBed('partial')
        await key('Digit3')
      }
    }
    console.log('Rammed')
    return positions
  }
  async function pave(id, positions, total = id + 1) {
    const base = id * tuning.length
    await key('Digit4')
    for (let i = 0; i < tuning.slots; i++) {
      if (i >= positions.length) {
        const b = layout.boulders[0]
        const n = ++mined
        await mine(b, 1, n === 1)
        const rockZ = b.z + [-0.94, 1.12, -1.04, 0.73][n - 1]
        const rockX = b.x + tuning.boulderRadius
        await stand(rockX, rockZ - 0.85)
        await aim(rockX, rockZ, 0.27)
      } else {
        const { px, pz, layer } = positions[i]
        await stand(px, pz - 0.91)
        await aim(px, pz, (layer + 1) * tuning.stoneHeight - 0.04)
      }
      await check('lift')
      await click()
      assert.equal(await carried.count(), 1)
      await check('set down|toss')
      const sx = (i % 3 - 1) * 1.6, sz = base + (i < 3 ? 0.9 : 2.7)
      await stand(sx, sz - 0.88)
      await aim(sx, sz, -0.4)
      await check('empty slot')
      if (!id && i === 3) await pair('lay-target')
      await click()
      assert.equal(await carried.count(), 0)
      if (!id && i === 2) {
        await stand(0, -0.82)
        await look(0, 0.79)
        await pair('lay')
      }
    }
    if (!id) {
      await notice(4, /Paved.*Clear/)
      const tones = await page.evaluate(() => window.tones)
      assert.ok(tones.every(t => t.state === 'running'))
      assert.equal(tones.filter(t => t.type === 'sine').length, 8)
      assert.equal(tones.filter(t => t.type === 'triangle').length, 12 + 2 * tuning.chipsPerStone)
      console.log('Completion, ram and pick sounds passed')
    }
    if (id) assert.equal(await page.locator('#notice').isVisible(), false)
    assert.equal(await count.innerText(), total + ' / 40 tiles')
    console.log('Paved', id + 1)
  }
  try {
    await click()
    assert.equal(await hint.isVisible(), false)
    await pair('reach')
    if (speed) {
      let total = 0
      for (const b of layout.boulders) {
        await mine(b, b.capacity)
        total += b.capacity
      }
      assert.equal(await page.evaluate(() => window.tones.length), total * tuning.chipsPerStone)
      console.log('Mined every boulder', layout.boulders.length, total)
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
      const first = await tile(0)
      const second = await tile(1)
      const swap = first[0]
      first[0] = second[0]
      second[0] = swap
      await pave(0, first)
      await pave(1, second)
      console.log('Cross-tile paving passed')
      const b = layout.boulders[0]
      await mine(b, b.capacity - mined)
      await roadside(b, 'gone')
      const nextRock = layout.boulders[1]
      await mine(nextRock, 4)
      await roadside(nextRock, 'half-mined')
      await stand(0, -2.65)
      await look(0, 0.31)
      await pair('road')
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
