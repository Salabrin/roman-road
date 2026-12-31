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
import { sample } from './rules/bed.ts'
import type { Point } from './rules/bed.ts'
import { earth } from './view/work.ts'
import { updateSurface } from './view/surface.ts'
import { drawTile, drawLoose, landscape } from './view/land.ts'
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
const loose = new Map<number, ReturnType<typeof drawLoose>>()
const keys = new Set<string>()
let tool = tools[0] as typeof tools[number]
// Chromium logs a security error even when a sandbox denial is caught.
// Opaque frames cannot inspect their parent's sandbox permissions.
const frame = window.frameElement
let fallback = window !== window.top && (window.origin === 'null' ||
  (frame instanceof HTMLIFrameElement && frame.hasAttribute('sandbox') && !frame.sandbox.contains('allow-pointer-lock')))
let drag: { x: number, y: number } | undefined
let pressing = false
type Stroke = {
  tool: 'spade' | 'rammer', start: number, landed: boolean, tile: number, point: Point, distance: number
}
let stroke: Stroke | undefined
let lastSwing = -Infinity
window.addEventListener('pointercancel', reset)
const locked = () => document.pointerLockElement === canvas
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

function aim() {
  const hit = PickWithRay(scene, camera.getForwardRay(camera.maxZ))
  const target: Target | undefined = hit?.pickedMesh?.metadata ?? undefined
  const position = hit?.pickedPoint
  const point = position ? { x: position.x, z: position.z } : undefined
  const distance = hit?.distance ?? Infinity
  return { target, point, distance, inReach: distance <= t.reach }
}

function work(order: Order) {
  if (!apply(road, order)) return false
  if (order.tool === 'billhook' || order.tool === 'hands') lastSwing = performance.now()
  if (order.tool === 'hands' && order.target === 'drop') {
    const stone = road.loose.at(-1)!
    loose.set(stone.id, drawLoose(material, stone))
    return true
  }
  if (order.tool === 'hands' && order.target === 'loose') {
    loose.get(order.id)?.dispose()
    loose.delete(order.id)
    return true
  }
  const tile = road.tiles[order.tile]
  if (order.tool === 'rammer' && next(tile) === 'ram') {
    updateSurface(tiles[order.tile][0], tile.bed)
    return true
  }
  if (order.tool === 'billhook' && next(tile) === 'dig') {
    for (const stone of tile.stones) {
      loose.get(stone.id)?.dispose()
      loose.delete(stone.id)
    }
  }
  for (const mesh of tiles[order.tile]) mesh.dispose()
  tiles[order.tile] = drawTile(material, road, order.tile)
  // Picking runs before the next render, including between rapid cuts.
  for (const mesh of tiles[order.tile]) mesh.computeWorldMatrix(true)
  return true
}

function begin(now: number, hit: ReturnType<typeof aim>) {
  const { target, inReach, point, distance } = hit
  if (stroke || !target || !point || !inReach || (tool !== 'spade' && tool !== 'rammer')) return
  if (now < road.ready[tool] || (target.kind !== 'ground' && !(tool === 'spade' && target.kind === 'exposed'))) return
  const tile = target.tile
  if (next(road.tiles[tile]) !== (tool === 'spade' ? 'dig' : 'ram')) return
  stroke = { tool, tile, start: now, distance, landed: false, point: {
    x: clamp(point.x, -t.width / 2, t.width / 2),
    z: clamp(point.z - tile * t.length, 0, t.length),
  } }
}

function land(action: Stroke, now: number) {
  const { tile, point, tool, start } = action
  action.landed = true
  const bed = road.tiles[tile].bed
  const removed = bed.removed
  const before = removed.left + removed.right
  const at = new Vector3(point.x, bed.heights[sample(point)], point.z + tile * t.length)
  if (!work({ tool, tile, point, timeMs: start })) return
  if (tool === 'spade') effects.toss(now, at, tile, removed, removed.left + removed.right - before)
  else {
    at.y = bed.heights[sample(point)]
    effects.dust(now, at)
  }
}

function release() {
  pressing = false
  drag = undefined
  stroke = undefined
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
  camera.rotation.x = clamp(camera.rotation.x + dy * t.sensitivity, -t.maxPitch, t.maxPitch)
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

  const hit = aim()
  if (tool === 'spade') pressing = true
  begin(performance.now(), hit)
  const { target, point, inReach } = hit
  if (!target || !inReach || !point) return
  const { tile, kind, index } = target
  if (tool === 'billhook' && kind === 'clump') work({ tile, tool, clump: index })
  if (tool !== 'hands') return
  if (kind === 'loose') work({ tool, target: kind, id: index })
  if (kind === 'exposed') work({ tool, target: kind, tile, id: index })
  if (kind === 'slot') work({ tool, target: kind, tile, index })
  if (kind === 'open' || kind === 'ground') work({ tool, target: 'drop', point })
})
window.addEventListener('pointerup', e => {
  if (e.button === 2) drag = undefined
  if (e.button === 0) pressing = false
})

function walk(seconds: number) {
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'))
  const side = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
  if (!forward && !side) return
  const distance = t.speed * seconds / Math.hypot(forward, side)
  const cos = Math.cos(camera.rotation.y), sin = Math.sin(camera.rotation.y)
  const p = camera.position
  p.x = clamp(p.x + distance * (side * cos + forward * sin), -t.walkX, t.walkX)
  p.z = clamp(p.z + distance * (forward * cos - side * sin), t.walkStart, t.tiles * t.length + t.walkPast)
}

window.addEventListener('resize', () => engine.resize())
let previous = performance.now()
engine.runRenderLoop(() => {
  const now = performance.now()
  const dt = Math.min(t.maxFrameMs, now - previous)
  previous = now
  walk(dt / 1000)
  if (stroke) {
    const age = now - stroke.start
    const dig = stroke.tool === 'spade'
    if (!stroke.landed && age >= (dig ? t.digContactMs : t.strikeMs)) land(stroke, now)
    if (age >= (dig ? t.strokeMs : t.strikeMs + t.recoveryMs)) stroke = undefined
  }
  const hit = aim()
  if (pressing && !stroke) begin(now, hit)
  pose(tool, road.held, swingAt(now - lastSwing), stroke && { age: now - stroke.start, distance: stroke.distance })
  effects.animate(now)
  hud(road, tool, hit.target, hit.inReach, locked(), fallback, hit.point)
  scene.render()
})
