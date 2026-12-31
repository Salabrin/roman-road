import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { PickWithRay } from '@babylonjs/core/Culling/ray'
import { tools } from './content.ts'
import { apply, next, start } from './rules/road.ts'
import type { Order } from './rules/road.ts'
import { tuning as t } from './tuning.ts'
import { sample, spadePhase } from './rules/bed.ts'
import type { Point } from './rules/bed.ts'
import { earth, workTools } from './view/work.ts'
import type { Contact, Drive } from './view/work.ts'
import { updateSurface } from './view/surface.ts'
import { drawTile, landscape } from './view/land.ts'
import type { Target } from './view/land.ts'
import { hands, swingAt } from './view/hands.ts'
import { hud } from './view/hud.ts'
import './style.css'

const canvas = document.querySelector('canvas')!
const engine = new Engine(canvas, true)
const scene = new Scene(engine)
scene.clearColor = Color4.FromHexString('#a9d9edff')
scene.skipPointerMovePicking = scene.skipPointerDownPicking = scene.skipPointerUpPicking = true
const camera = new FreeCamera('eye', new Vector3(0, t.eye, -2.7), scene)
camera.minZ = 0.05
camera.maxZ = 260
camera.fov = 1.24
camera.rotation.x = 0.31
const light = new HemisphericLight('day', new Vector3(-0.4, 1, -0.35), scene)
light.groundColor = new Color3(0.38, 0.42, 0.46)
const material = new StandardMaterial('plain', scene)
material.specularColor = Color3.Black()
const road = start(t.seed)
landscape(material)
const tiles = road.tiles.map((_, i) => drawTile(material, road, i))
const pose = hands(camera, material)

const effects = earth(material)
const showTools = workTools(material)
const keys = new Set<string>()
let tool = tools[0] as typeof tools[number]
// Chromium logs a security error even when a sandbox denial is caught.
// Opaque frames cannot inspect their parent's sandbox permissions.
const frame = window.frameElement
let fallback = window !== window.top && (window.origin === 'null' ||
  (frame instanceof HTMLIFrameElement && frame.hasAttribute('sandbox') && !frame.sandbox.contains('allow-pointer-lock')))
let drag: { x: number, y: number } | undefined
let pressing = false
let ramStart: number | undefined
let impact: (Contact & { time: number }) | undefined
let dig: (Drive & { tile: number, point: Point }) | undefined
let lastSwing = -Infinity
window.addEventListener('pointercancel', reset)
const locked = () => document.pointerLockElement === canvas
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

function aim() {
  const hit = PickWithRay(scene, camera.getForwardRay(camera.maxZ))
  const target: Target | undefined = hit?.pickedMesh?.metadata ?? undefined
  const position = hit?.pickedPoint
  const point = target && position && {
    x: clamp(position.x, -t.width / 2, t.width / 2),
    z: clamp(position.z - target.tile * t.length, 0, t.length),
  }
  return { target, point, inReach: !!hit && hit.distance <= t.reach }
}

function work(order: Order) {
  if (!apply(road, order)) return false
  const tile = road.tiles[order.tile]
  if (order.tool === 'rammer' && next(tile) === 'ram') {
    updateSurface(tiles[order.tile][0], tile.bed)
    return true
  }
  if (order.tool === 'billhook' || order.tool === 'hands') lastSwing = performance.now()
  for (const mesh of tiles[order.tile]) mesh.dispose()
  tiles[order.tile] = drawTile(material, road, order.tile)
  return true
}

function contact(tile: number, point: Point): Contact {
  const height = road.tiles[tile].bed.heights[sample(point)]
  return { at: new Vector3(point.x, height, point.z + tile * t.length), yaw: camera.rotation.y }
}

function heave(now: number) {
  if (!dig || dig.lifted !== undefined) return
  const elapsedMs = now - dig.start
  if (spadePhase(elapsedMs) === 'expired') {
    dig.lifted = dig.start + t.driveMs + t.seatedMs
    return
  }
  const { tile, point, at } = dig
  const removed = road.tiles[tile].bed.removed
  const before = removed.left + removed.right
  dig.lifted = now
  if (work({ tile, tool: 'spade', point, elapsedMs }))
    effects.toss(now, at, tile, removed, removed.left + removed.right - before)
}

function release() {
  pressing = false
  ramStart = undefined
  impact = undefined
  drag = undefined
  dig = undefined
}
function reset() {
  keys.clear()
  release()
}
function select(index: number) {
  if (tools[index] === tool) return
  release()
  lastSwing = -Infinity
  tool = tools[index]
}

window.addEventListener('blur', reset)
document.addEventListener('pointerlockchange', reset)
document.addEventListener('pointerlockerror', () => { fallback = true })
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'Escape') {
    reset()
    if (locked()) document.exitPointerLock()
  }
  keys.add(e.code)
  if (/^Digit[1-4]$/.test(e.code)) select(Number(e.code.at(-1)) - 1)
})
window.addEventListener('keyup', e => keys.delete(e.code))
canvas.addEventListener('wheel', e => {
  e.preventDefault()
  select((tools.indexOf(tool) + Math.sign(e.deltaY) + tools.length) % tools.length)
}, { passive: false })
canvas.addEventListener('contextmenu', e => e.preventDefault())
window.addEventListener('pointermove', e => {
  let dx = e.movementX, dy = e.movementY
  if (!locked()) {
    if (!drag || !(e.buttons & 2)) return
    dx = e.clientX - drag.x
    dy = e.clientY - drag.y
    drag = { x: e.clientX, y: e.clientY }
  }
  camera.rotation.y += dx * t.sensitivity
  camera.rotation.x = clamp(camera.rotation.x + dy * t.sensitivity, -1.56, 1.56)
})
canvas.addEventListener('pointerdown', async e => {
  if (!locked()) canvas.setPointerCapture(e.pointerId)
  if (e.button === 2) {
    drag = { x: e.clientX, y: e.clientY }
    return
  }
  if (e.button !== 0) return
  if (!locked() && !fallback) {
    try { await canvas.requestPointerLock() }
    catch { fallback = true }
    return
  }

  const now = performance.now()
  if (tool === 'spade' && dig) {
    heave(now)
    return
  }
  const { target, point, inReach } = aim()
  if (!target || !inReach || !point) return
  const { tile, kind, index } = target
  if (tool === 'billhook' && kind === 'clump') work({ tile, tool, clump: index })
  if (tool === 'spade' && (kind === 'ground' || kind === 'exposed') && next(road.tiles[tile]) === 'dig')
    dig = { tile, point, start: now, ...contact(tile, point) }
  if (tool === 'rammer') pressing = true
  if (tool === 'hands') {
    if (road.held && (kind === 'drop' || kind === 'pile'))
      work({ tile, tool, target: 'drop', index: road.held.index })
    else if (kind === 'pile' || kind === 'slot' || kind === 'exposed')
      work({ tile, tool, target: kind, index })
  }
})
window.addEventListener('pointerup', e => {
  drag = undefined
  if (e.button === 0) {
    pressing = false
    ramStart = undefined
  }
})

function walk(seconds: number) {
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'))
  const side = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
  if (!forward && !side) return
  const distance = t.speed * seconds / Math.hypot(forward, side)
  const cos = Math.cos(camera.rotation.y), sin = Math.sin(camera.rotation.y)
  const p = camera.position
  p.x = clamp(p.x + distance * (side * cos + forward * sin), -5, 5)
  p.z = clamp(p.z + distance * (forward * cos - side * sin), -6, t.tiles * t.length + 1)
}

window.addEventListener('resize', () => engine.resize())
let previous = performance.now()
engine.runRenderLoop(() => {
  const now = performance.now()
  const dt = Math.min(t.maxFrameMs, now - previous)
  previous = now
  walk(dt / 1000)
  const { target, point, inReach } = aim()
  if (dig && dig.lifted === undefined && spadePhase(now - dig.start) === 'expired') heave(now)
  if (dig?.lifted !== undefined && now - dig.lifted >= t.heaveMs) dig = undefined
  const phase = dig && (dig.lifted !== undefined ? 'returning' : spadePhase(now - dig.start))

  let blow: Contact | undefined
  let lift = 0
  if (pressing && tool === 'rammer' && target?.kind === 'ground' && point && inReach && next(road.tiles[target.tile]) === 'ram') {
    ramStart ??= now
    const tile = target.tile
    const cycle = now - ramStart
    if (cycle >= t.beatMs) {
      // A suspended tab must never catch up with invisible blows.
      ramStart = now - cycle % t.beatMs
      work({ tile, tool, point })
      impact = { ...contact(tile, point), time: now }
      effects.dust(now, impact.at)
    } else {
      blow = contact(tile, point)
      const pause = impact && impact.time >= ramStart ? t.contactMs : 0
      const p = Math.max(0, (cycle - pause) / (t.beatMs - pause))
      lift = p < t.riseFraction ? Math.sin(Math.PI / 2 * p / t.riseFraction)
        : 1 - ((p - t.riseFraction) / (1 - t.riseFraction)) ** 2
    }
  } else ramStart = undefined
  if (impact && now - impact.time < t.contactMs) {
    blow = impact
    lift = 0
  }
  pose(tool, road.held?.index, swingAt(now - lastSwing), !!dig || !!blow)
  showTools(now, dig, blow, lift)
  effects.animate(now)
  hud(road, tool, target, inReach, locked(), fallback, phase)
  scene.render()
})
