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
  await mkdir('artifacts/screens', { recursive: true })
  const shot = name => page.screenshot({ path: 'artifacts/screens/' + name + '.png' })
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
  await mouse.move(490, 389)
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
  async function tile(n) {
    console.log('Start tile', n)
    await key('Digit1')
    await look(0, 0.31)
    await walk('KeyW', n === 1 ? 500 : 1059)
    for (const [x, z] of [[0, 1.8], [-1.39, 0.79], [1.39, 0.79], [-1.39, 2.81], [1.39, 2.81]]) {
      await target(x, z, 0.25)
      if (n === 1 && x < 0 && z > 2) {
        await look(0, 0.53)
        await pair('clear')
        await target(x, z, 0.25)
      }
      await click()
    }
    await look(0, 0.56)
    await checkHint('Press 2')
    console.log('Cleared')
    await mouse.wheel(0, 100)
    await checkHint('Hold on each bump')
    for (const x of [-1.2, 1.2]) {
      for (const z of [0.9, 2.7]) {
        await target(x, z, 0.34)
        await mouse.down()
        await active.waitFor({ state: 'hidden' })
        await mouse.up()
      }
      if (x < 0 && n === 1) {
        await look(0, 0.56)
        await pair('level')
      }
    }
    await look(0, 0.56)
    await checkHint('Press 3')
    console.log('Leveled')
    await key('Digit3')
    await target(0, 1.8, -0.15)
    for (let i = 0; i < 6; i++) {
      await mouse.down()
      await page.locator('#meter').waitFor()
      if (n === 1 && i === 3) await pair('dig')
      await page.waitForFunction(() => parseFloat(document.querySelector('#meter b').style.left) >= 78)
      await mouse.up()
      await wait(100)
    }
    await checkHint('Press 4')
    console.log('Dug')
    await key('Digit4')
    for (const i of [5, 4, 3, 2, 1, 0]) {
      // Take from the opposite column so pickup and placement differ.
      const stone = [3.18 + (1 - i % 2) * 0.75, 0.89 + Math.floor(i / 2) * 0.91, 0.29]
      await target(...stone)
      await click()
      await page.locator('#tool').filter({ hasText: 'Hands · Stone' }).waitFor()
      if (n === 1 && i === 2) {
        await look(0.28, 0.56)
        await pair('lay')
      }
      await target((i % 3 - 1) * 1.6, i < 3 ? 0.9 : 2.7, -0.3)
      await checkHint('empty slot')
      await click()
      await checkHint(i ? 'on the pile' : 'Tile finished')
      if (i && n === 1) {
        // Check low on the same block. The original high ray can now
        // land on the top of the next stone behind the empty space.
        await point(stone[0], stone[1], 0.12)
        assert.equal(await active.count(), 0, 'The lifted stone should be gone')
      }
    }
    assert.equal(await page.locator('#count').innerText(), n + ' / 40 tiles')
    console.log('Paved', n)
  }
  try {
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
