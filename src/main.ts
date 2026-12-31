import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { PickWithRay } from '@babylonjs/core/Culling/ray'
import { tools } from './content.ts'
import { apply, meterAt, next, start } from './rules/road.ts'
import type { Order } from './rules/road.ts'
import { tuning as t } from './tuning.ts'
import { bumpScale, drawTile, landscape } from './view/land.ts'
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
const road = start(42)
landscape(material)
const tiles = road.tiles.map((_, i) => drawTile(material, road, i))
const pose = hands(camera, material)

const keys = new Set<string>()
let tool = tools[0] as typeof tools[number]
// Chromium logs a security error even when a sandbox denial is caught.
// Opaque frames cannot inspect their parent's sandbox permissions.
const frame = window.frameElement
let fallback = window !== window.top && (window.origin === 'null' ||
  (frame instanceof HTMLIFrameElement && frame.hasAttribute('sandbox') && !frame.sandbox.contains('allow-pointer-lock')))
let drag: { x: number, y: number } | undefined
let pressing = false
let pounding: Target | undefined
let dig: { tile: number, time: number } | undefined
let lastSwing = -Infinity
window.addEventListener('pointercancel', reset)
const locked = () => document.pointerLockElement === canvas
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

function aim() {
  const hit = PickWithRay(scene, camera.getForwardRay(camera.maxZ))
  const target: Target | undefined = hit?.pickedMesh?.metadata ?? undefined
  return { target, inReach: !!hit && hit.distance <= t.reach }
}

function work(order: Order) {
  if (!apply(road, order)) return
  const tile = road.tiles[order.tile]
  if (order.tool === 'rammer' && tile.levelMs[order.bump] < t.levelMs) {
    const bump = tiles[order.tile].find(mesh => mesh.metadata.kind === 'bump' && mesh.metadata.index === order.bump)!
    bump.scaling.y = bumpScale(tile.levelMs[order.bump])
    return
  }
  if (order.tool !== 'rammer') lastSwing = performance.now()
  for (const mesh of tiles[order.tile]) mesh.dispose()
  tiles[order.tile] = drawTile(material, road, order.tile)
}

function release() {
  pressing = false
  drag = undefined
  pounding = undefined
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
  if (dx || dy) pounding = undefined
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

  pressing = true
  const { target, inReach } = aim()
  if (!target || !inReach) return
  const { tile, kind, index } = target
  if (tool === 'billhook' && kind === 'clump') work({ tile, tool, clump: index })
  if (tool === 'spade' && next(road.tiles[tile]) === 'dig') dig = { tile, time: performance.now() }
  if (tool === 'hands' && (kind === 'pile' || kind === 'slot')) work({ tile, tool, target: kind, index })
})
window.addEventListener('pointerup', e => {
  drag = undefined
  if (e.button !== 0) { release(); return }
  pressing = false
  pounding = undefined
  if (dig) {
    const { target, inReach } = aim()
    if (target?.tile === dig.tile && inReach)
      work({ tile: dig.tile, tool: 'spade', meter: meterAt(performance.now() - dig.time) })
    dig = undefined
  }
})

function walk(seconds: number) {
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'))
  const side = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
  if (!forward && !side) return
  pounding = undefined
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
  const dt = Math.min(100, now - previous)
  previous = now
  walk(dt / 1000)
  // A stationary aim should keep pounding as the surface sinks below the ray.
  const { target, inReach } = pounding ? { target: pounding, inReach: true } : aim()
  let beat = 0
  if (pressing && tool === 'rammer' && target?.kind === 'bump' && inReach) {
    work({ tile: target.tile, tool, bump: target.index, heldMs: dt })
    const ms = road.tiles[target.tile].levelMs[target.index]
    pounding = ms < t.levelMs ? target : undefined
    beat = Math.sin(Math.PI * (ms % t.beatMs) / t.beatMs)
  }
  const fill = dig ? meterAt(now - dig.time) : null
  pose(tool, road.carrying, swingAt(now - lastSwing), beat, fill ?? 0)
  hud(road, tool, target, inReach, locked(), fallback, fill)
  scene.render()
})
