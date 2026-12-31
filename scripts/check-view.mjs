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
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('console', item => {
    console.log(item.type(), item.text())
    if (['error', 'warning'].includes(item.type())) errors.push(item.text())
  })
  page.on('pageerror', e => { console.log(e.stack); errors.push(e.message) })
  page.on('request', req => { if (!req.url().startsWith(host + '/')) errors.push(req.url()) })
  page.setDefaultTimeout(5000)
  const wait = ms => page.waitForTimeout(ms)
  await mkdir('artifacts/fix3/screens', { recursive: true })
  const shot = name => page.screenshot({ path: 'artifacts/fix3/screens/' + name + '.png' })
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
  await page.goto(host)
  const frame = page.frameLocator('iframe')
  await frame.locator('#look').getByText(/Hold right/).waitFor()
  await frame.locator('canvas').hover()
  await frame.locator('#hint').filter({ hasText: 'Move closer' }).waitFor()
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
  await hint.filter({ hasText: 'Move closer' }).waitFor()
  assert.equal(await page.title(), 'Roman Road · One tile at a time')
  assert.equal(await page.locator('small').innerText(), 'Stage 1 · 05 · ' + commit)
  await wait(450)
  await page.clock.pauseAt(new Date(epoch.getTime() + 30000))
  await pair('start')
  await mouse.click(640, 360)
  await page.waitForFunction(() => !!document.pointerLockElement, undefined, { polling: 50 })
  await advance(40)
  console.log('Title, stamp, pointer lock passed', commit)
  const click = async () => { await mouse.down(); await mouse.up(); await advance(50) }
  const check = async text => assert.match(await hint.innerText(), new RegExp(text, 'i'))
  const layout = start(tuning.seed)
  let x = 0, z = -2.7
  async function look(yaw, pitch) {
    await mouse.move(640 + Math.round(yaw / tuning.sensitivity), 360 + Math.round((pitch - 0.31) / tuning.sensitivity))
    await advance(32)
    await advance(20)
  }
  async function walk(dx, dz) {
    // Move along a single world axis, keeping the view facing down the road.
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
    if (dx) x += delta
    else z += delta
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
        // The crosshair has a dark teal outline. Exclude its 20px box.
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
  async function tile(id) {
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
      await check('Move closer')
      await aim(0, limit - 0.12)
      await check('sweep')
      console.log('Corners and reach passed')
    }
    for (const row of [0.9, 2.7]) {
      const at = base + row
      await stand(-1.6, at - 0.8)
      await aim(-1.6, at)
      await check('sweep')
      await mouse.down()
      for (let i = 0; i < 3; i++) {
        if (!id && row === 0.9 && !i) {
          await walk(0.64, 0)
          await pair('dig')
          await walk(0.96, 0)
        } else if (i < 2) await walk(1.6, 0)
        else await mouse.up() // releasing during the last stroke still finishes it
        await advance(i < 2 ? 100 : tuning.strokeMs + 100)
      }
      if (!id && row === 0.9) {
        await stand(0, base - 0.6)
        await look(0, 0.83)
        await pair('trench')
      }
    }
    console.log('Swept')
    await key('Digit4')
    const positions = []
    for (const [i, stone] of stones.entries()) {
      const at = base + stone.z
      await stand(stone.x, at - 0.72)
      await aim(stone.x, at, -0.19)
      await check('lift')
      await click()
      assert.equal(await carried.count(), 1)
      await click()
      assert.equal(await carried.count(), 1, 'cannot put down inside trench')
      const px = [-3.12, 3.24, -3.48, 2.97, -3.18, 3.53][i]
      const pz = base + [0.53, 0.63, 1.48, 1.89, 2.85, 2.93][i]
      positions.push({ px, pz })
      await stand(px, pz - 1)
      await aim(px, pz)
      if (!id && !i) await pair('carry')
      await click()
      assert.equal(await carried.count(), 0)
    }
    console.log('Free drops')
    if (!id) {
      await stand(1.1, base + 1.8)
      await look(Math.PI / 2, 0.62)
      await pair('stones')
    }
    await key('Digit3')
    const areas = [0.9, 2.7].flatMap(row => [-1.2, 1.2].map(px => ({ px, pz: row + base })))
    for (const [i, p] of areas.entries()) {
      await stand(p.px, p.pz - 0.63)
      await aim(p.px, p.pz, -0.37)
      await check('blow')
      let initial, partial
      for (let hit = 0; hit < tuning.blows; hit++) {
        await mouse.down()
        if (!id && !i) {
          for (let j = 0; j < 14; j++) {
            await advance(40)
            const red = await bedFrame('blow-' + hit + '-' + j)
            if (!hit && !j) initial = red
            if (!hit && j === 13) partial = red
            if (hit && j === 13) assert.ok(red < partial && partial < initial)
            if (j === 8 && !hit) await pair('impact')
          }
          if (!hit) {
            await advance(900)
            assert.equal(await bedFrame('held'), partial, 'Holding must not strike twice')
          }
        } else await advance(tuning.strikeMs + tuning.recoveryMs + 30)
        await mouse.up()
      }
      if (!id && i === 1) {
        await stand(0, base - 0.6)
        await look(0, 0.82)
        await pair('ram')
      }
    }
    console.log('Rammed')
    return positions
  }
  async function pave(id, positions) {
    const base = id * tuning.length
    await key('Digit4')
    for (const [i, { px, pz }] of positions.entries()) {
      await stand(px, pz - 0.91)
      await aim(px, pz, 0.2)
      await check('lift')
      await click()
      assert.equal(await carried.count(), 1)
      await aim(px, pz, 0.2)
      await check('open ground')
      const sx = (i % 3 - 1) * 1.6, sz = base + (i < 3 ? 0.9 : 2.7)
      await stand(sx, sz - 0.88)
      await aim(sx, sz, -0.4)
      await check('empty slot')
      if (!id && i === 3) await pair('lay')
      await click()
      assert.equal(await carried.count(), 0)
    }
    assert.equal(await count.innerText(), id + 1 + ' / 40 tiles')
    console.log('Paved', id + 1)
  }
  try {
    await click()
    await check('Move closer')
    await pair('reach')
    await pave(0, await tile(0))
    const second = await tile(1)
    const third = await tile(2)
    // Carry one stone in each direction across the boundary.
    const swap = second[0]
    second[0] = third[0]
    third[0] = swap
    await pave(1, second)
    await pave(2, third)
    console.log('Cross-tile paving passed')
    await stand(0, -2.65)
    await look(0, 0.31)
    await pair('road')
    await key('Escape')
    await advance(50)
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
