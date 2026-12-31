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
  await mkdir('artifacts/fix2/screens', { recursive: true })
  const shot = name => page.screenshot({ path: 'artifacts/fix2/screens/' + name + '.png' })
  const mouse = page.mouse
  const keyboard = page.keyboard
  const key = code => keyboard.press(code)
  async function click() {
    await mouse.down()
    await mouse.up()
    await wait(75)
  }
  async function pair(name) {
    for (const [width, height] of [[1920, 1080], [1280, 720]]) {
      await page.setViewportSize({ width, height })
      await wait(200)
      await shot(name + '-' + width)
    }
  }

  // A sandbox without pointer-lock permission, with an opaque origin.
  await page.goto(host)
  const frame = page.frameLocator('iframe')
  await frame.locator('#look').getByText(/Hold right/).waitFor()
  await frame.locator('canvas').hover()
  await frame.locator('#aim.active').waitFor()
  await wait(400)
  await mouse.move(640, 360)
  await mouse.down({ button: 'right' })
  await mouse.move(771, 344)
  await mouse.up({ button: 'right' })
  await wait(150)
  await shot('drag')
  await frame.locator('#aim.active').waitFor()
  await click()
  await frame.locator('#aim.active').waitFor({ state: 'hidden' })
  await mouse.down({ button: 'right' })
  await mouse.move(640, 360)
  await mouse.up({ button: 'right' })
  await wait(200)
  await shot('back')
  await frame.locator('#aim.active').waitFor()
  console.log('Frame: right drag and cut passed')

  await page.goto(host + '/stage/index.html')
  const hint = page.locator('#hint')
  const active = page.locator('#aim.active')
  await active.waitFor()
  const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
  assert.equal(await page.title(), 'Roman Road · One tile at a time')
  assert.equal(await page.locator('small').innerText(), 'Stage 1 · 04 · ' + commit)
  console.log('Title and stamp passed', commit)
  await wait(500)
  await pair('start')
  await mouse.click(640, 360)
  await page.waitForFunction(() => document.pointerLockElement === document.querySelector('canvas'))
  console.log('Pointer locked')
  async function walk(code, ms) {
    await keyboard.down(code)
    await wait(ms)
    await keyboard.up(code)
    await wait(120)
  }
  async function look(yaw, pitch) {
    await mouse.move(640 + Math.round(yaw / 0.0025), 360 + Math.round((pitch - 0.31) / 0.0025))
    await wait(80)
  }
  async function point(x, z, y = 0) {
    const distance = z + 1
    await look(Math.atan2(x, distance), Math.atan2(1.75 - y, Math.hypot(x, distance)))
  }
  async function target(x, z, y = 0) {
    await point(x, z, y)
    await active.waitFor()
  }
  async function checkHint(text) {
    await hint.filter({ hasText: text }).waitFor()
  }
  // Use the public seed to plan where to look. All actions go through Chrome.
  const layout = start(tuning.seed)
  const sweep = [
    { x: -1.6, z: 0.9 }, { x: 0, z: 0.9 }, { x: -1.6, z: 2.7 },
    { x: 1.6, z: 0.9 }, { x: 0, z: 2.7 }, { x: 1.6, z: 2.7 },
  ]
  async function tile(n) {
    console.log('Start tile', n)
    await key('Digit1')
    await look(0, 0.31)
    await walk('KeyW', n === 1 ? 500 : 1059)
    const { plants, stones } = layout.tiles[n - 1]
    for (const plant of plants.toSorted((a, b) => a.z - b.z)) {
      await target(plant.x, plant.z, plant.size * 0.24)
      for (let cut = 0; cut < plant.cuts; cut++) {
        await active.waitFor()
        await click()
      }
      if (n === 1 && plant.cuts > 1) {
        await look(0, 0.54)
        await pair('clear')
      }
    }
    await look(0, 0.56)
    await checkHint('Press 2')
    console.log('Cleared')
    await mouse.wheel(0, 100)
    await checkHint('drive')
    if (n === 1) {
      await point(-1.6, 0.9)
      await click()
      await checkHint('heave')
      await checkHint('drive')
      console.log('Expired drive returned empty')
    }
    for (const [i, p] of sweep.entries()) {
      await point(p.x, p.z)
      await click()
      await checkHint('heave')
      if (n === 1 && i === 0) {
        await shot('seated-1280')
        // Turn off the trench before the heave. The original corner must dig.
        await look(-1.12, 0.38)
      }
      if (n === 1 && i === 3) await shot('seated-1920')
      await click()
      if (n === 1 && (i === 1 || i === 3)) {
        await wait(tuning.throwDelayMs + 65)
        await shot('throw-' + (i === 1 ? 1280 : 1920))
      }
      await wait(tuning.throwDelayMs + tuning.throwMs)
      if (n === 1 && i === 2) {
        await look(0, 0.62)
        await pair('dig')
        await page.setViewportSize({ width: 1920, height: 1080 })
      }
    }
    if (n === 1) {
      await look(0.72, 0.5)
      await pair('bank')
    }
    await key('Digit4')
    for (const [i, stone] of stones.toSorted((a, b) => a.z - b.z).entries()) {
      await target(stone.x, stone.z, -0.2)
      await checkHint('lift')
      await click()
      await checkHint('marked pile')
      if (n === 1 && !i) {
        await look(0.46, 0.52)
        await pair('carry')
        await click()
        await checkHint('marked pile')
      }
      await target(tuning.pileX, 1.8, 0.02)
      await click()
      await page.locator('#tool').filter({ hasText: 'Hands · Stone' }).waitFor({ state: 'hidden' })
      if (n === 1 && i === 2) {
        await look(0.24, 0.59)
        await pair('lift')
      }
    }
    await look(0, 0.56)
    await checkHint('Press 3')
    console.log('Dug and carried to pile')
    await key('Digit3')
    await checkHint('strike')
    const areas = [0.9, 2.7].flatMap(z => [-1.2, 1.2].map(x => ({ x, z })))
    for (const [i, p] of areas.entries()) {
      await target(p.x, p.z, -0.37)
      await mouse.down()
      if (n === 1 && (i === 0 || i === 2)) {
        await wait(tuning.beatMs)
        await shot('impact-' + (i === 0 ? 1280 : 1920))
        await wait(tuning.beatMs + 80)
      } else await wait(2 * tuning.beatMs + 110)
      await mouse.up()
      if (n === 1 && i === 1) {
        await look(0, 0.62)
        await pair('ram')
        await page.setViewportSize({ width: 1920, height: 1080 })
      }
    }
    await look(0, 0.56)
    await checkHint('Press 4')
    if (n === 1) await page.setViewportSize({ width: 1280, height: 720 })
    console.log('Rammed')
    await key('Digit4')
    for (const i of [5, 4, 3, 2, 1, 0]) {
      // Take from the opposite column so pickup and placement differ.
      // Clear the near row first so nearer stones can't occlude the
      // low verification ray on a still occupied row.
      const stone = [3.18 + (1 - i % 2) * 0.75, 0.89 + Math.floor((5 - i) / 2) * 0.91, 0.12]
      await target(...stone)
      await click()
      await page.locator('#tool').filter({ hasText: 'Hands · Stone' }).waitFor()
      if (n === 1 && i === 2) {
        await look(0.28, 0.56)
        await pair('lay')
      }
      await target((i % 3 - 1) * 1.6, i < 3 ? 0.9 : 2.7, -0.4)
      await checkHint('empty slot')
      await click()
      await checkHint(i ? 'on the pile' : 'Tile finished')
      if (i && n === 1) {
        await point(...stone)
        assert.equal(await active.count(), 0, 'The lifted stone should be gone')
      }
    }
    assert.equal(await page.locator('#count').innerText(), n + ' / 40 tiles')
    console.log('Paved', n)
  }
  try {
    await walk('KeyW', 5030)
    await walk('KeyD', 1650)
    await look(-Math.PI / 2, 0.43)
    await pair('plants')
    await key('Escape')
    await page.reload()
    await active.waitFor()
    await wait(400)
    await mouse.click(640, 360)
    await page.waitForFunction(() => !!document.pointerLockElement)
    for (let n = 1; n <= 3; n++) await tile(n)
    await look(0, 0.31)
    await walk('KeyS', 2250)
    await pair('road')
    await key('Escape')
    await page.waitForFunction(() => !document.pointerLockElement)
    console.log('Escape released capture')
    assert.deepEqual(errors, [])
    console.log('No console warnings, errors or external requests')
  } catch (error) {
    console.log(await page.locator('body').innerText())
    await shot('failure')
    throw error
  }
} finally {
  await browser.close()
  server.close()
}
