import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { PickWithRay } from '@babylonjs/core/Culling/ray'
import { Charge } from './rules/charge.ts'
import { outsideRocks } from './rules/supply.ts'
import { tools } from './content.ts'
import { advance, apply, finished, greenHit, readings, plantAt, stoneAt, readyPlace, start } from './rules/road.ts'
import type { Order } from './rules/road.ts'
import { tuning as t } from './tuning.ts'
import { sample, placeAt } from './rules/bed.ts'
import type { Point } from './rules/bed.ts'
import { earth } from './view/work.ts'
import { drawTile, drawRock, drawLoose, moveLoose, landscape } from './view/land.ts'
import type { Target } from './view/land.ts'
import { hands, swingAt } from './view/hands.ts'
import { cues, sound, unlockSound } from './view/feedback.ts'
import { completed, hud } from './view/hud.ts'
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
const rocks = new Map(road.boulders.map(b => [b.first, drawRock(material, b)]))
const pose = hands(camera, material)

const effects = earth(material, camera)
const feedback = cues(material, tiles, road)
const progress = tiles.map(() => new Set<number>())
const drawn = tiles.map(() => 0)
function refresh() {
  // Boundary normals also read one row on either side of the join.
  const redraw = new Set<number>()
  for (const [id, tile] of road.tiles.entries()) {
    if (tile.revision === drawn[id]) continue
    drawn[id] = tile.revision
    for (let i = id - 1; i <= id + 1; i++) if (tiles[i]) redraw.add(i)
  }
  for (const id of redraw) {
    for (const mesh of tiles[id]) mesh.dispose()
    tiles[id] = drawTile(material, road, id)
    for (const mesh of tiles[id]) mesh.computeWorldMatrix(true)
  }
}
function announce(now: number) {
  for (const [id, tile] of road.tiles.entries()) {
    readings(tile).forEach((done, step) => {
      if (!done || progress[id].has(step)) return
      progress[id].add(step)
      if (step === 1) effects.finishHeap(id, tile.bed.removed)
      feedback.flash(id, now)
      sound('finish')
      completed(id, step, now, finished(road) === road.tiles.length)
    })
  }
}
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
const charge = new Charge()
let jolt = -Infinity
let readyPose = 0
type Stroke = {
  glance?: boolean, obstacle?: number, holdMs: number, hard: boolean, contact?: Vector3,
  tool: 'spade' | 'rammer' | 'pick', start: number, landed: boolean, tile: number, point: Point, distance: number
}
let stroke: Stroke | undefined
let lastSwing = -Infinity
window.addEventListener('pointercancel', reset)
const locked = () => document.pointerLockElement === canvas
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

function aim() {
  // The pick alone sees through loose stones, even a full pile.
  // Triangle tolerance is relative to face size. On the long verge
  // triangles the default admits hits centimetres inside the trench.
  const ray = camera.getForwardRay(camera.maxZ)
  ray.epsilon = 1e-7
  const hit = PickWithRay(scene, ray, tool === 'pick'
    ? mesh => mesh.isPickable && mesh.isEnabled() && mesh.isVisible && mesh.metadata?.kind !== 'loose'
    : undefined)
  let target: Target | undefined = hit?.pickedMesh?.metadata ?? undefined
  const position = hit?.pickedPoint
  const point = position ? { x: position.x, y: position.y, z: position.z } : undefined
  if (point && target && Math.abs(point.x) <= t.width / 2 && point.z >= 0 && point.z < t.length * t.tiles) {
    const id = target.tile >= 0 ? target.tile : Math.floor(point.z / t.length)
    const local = { x: point.x, z: point.z - id * t.length }
    if (tool === 'hands' && road.held !== null) {
      const index = placeAt(local)
      const kind = road.tiles[id].slots[index] !== null ? 'paved' : readyPlace(road, id, index) ? 'slot' : 'ground'
      target = { tile: id, kind, index }
    } else if (target.kind === 'loose') target = { ...target, tile: id }
  }
  const distance = hit?.distance ?? Infinity
  const nearFeet = !!point && point.y < t.eye && distance <= t.reach &&
    Math.hypot(point.x - camera.position.x, point.z - camera.position.z) <= t.placeRadius
  return { target, point, distance, inReach: distance <= t.reach, nearFeet,
    mesh: hit?.pickedMesh, position }
}

function work(order: Order) {
  const count = road.loose.length
  if (!apply(road, order)) return false
  if (road.loose.length > count) {
    const stone = road.loose.at(-1)!
    loose.set(stone.id, drawLoose(material, stone))
  }
  if (order.tool === 'pick') {
    const id = order.first
    rocks.get(id)?.dispose()
    rocks.delete(id)
    const b = road.boulders.find(b => b.first === id)
    if (b) rocks.set(id, drawRock(material, b))
    return true
  }
  if (order.tool === 'billhook' || order.tool === 'hands') lastSwing = performance.now()
  if (order.tool === 'hands' && order.target === 'loose') {
    loose.get(order.id)?.dispose()
    loose.delete(order.id)
  }
  refresh()
  return true
}

function begin(now: number, hit: ReturnType<typeof aim>, holdMs = 0) {
  const { target, inReach, point, distance } = hit
  if (stroke || !target || !point || !inReach) return
  if (tool === 'pick' && target.kind === 'boulder' && now >= road.ready.pick) {
    stroke = { tool, tile: target.index, start: now, distance, point, contact: hit.position!,
      landed: false, hard: false, holdMs: 0 }
    return
  }
  if (tool !== 'spade' && tool !== 'rammer') return
  const tile = target.tile
  if (now < road.ready[tool] || tile < 0 || target.kind === 'paved') return
  const local = { x: clamp(point.x, -t.width / 2, t.width / 2), z: clamp(point.z - tile * t.length, 0, t.length) }
  const root = target.kind === 'clump' ? target.index : plantAt(road.tiles[tile], local)
  const stone = tool === 'rammer' ? (target.kind === 'loose' || target.kind === 'exposed'
    ? target.index : stoneAt(road, tile, local)?.id) : undefined
  const glance = root >= 0 && stone === undefined
  stroke = { tool, tile, holdMs, hard: tool === 'rammer' && greenHit(road, holdMs), start: now,
    distance, landed: false, point: local, glance, obstacle: glance ? root : stone }
}

function land(action: Stroke, now: number) {
  const { tile, point, tool, start } = action
  action.landed = true
  if (tool === 'pick') {
    if (work({ tool, first: tile, timeMs: start })) {
      sound('chip')
      effects.dust(now, action.contact!, false, true)
    }
    return
  }
  if (action.obstacle !== undefined) {
    const kind = action.glance ? 'clump' : 'exposed'
    const mesh = tiles[tile].find(m => m.metadata.kind === kind && m.metadata.index === action.obstacle)
      ?? loose.get(action.obstacle)
    if (mesh) feedback.knock(mesh, now)
    if (!action.glance) sound('knock')
    return
  }
  const bed = road.tiles[tile].bed
  const before = tool === 'spade' ? road.tiles.map(t => t.bed.removed) : null
  const at = new Vector3(point.x, bed.heights[sample(point)], point.z + tile * t.length)
  if (!work({ tool, tile, point, timeMs: start, holdMs: action.holdMs })) return
  if (before) {
    for (const [id, volume] of before.entries()) {
      const removed = road.tiles[id].bed.removed
      if (removed > volume) effects.toss(start, id, removed, removed - volume)
    }
  } else {
    at.y = bed.heights[sample(point)]
    effects.dust(now, at, action.hard)
    if (action.hard) jolt = now
    sound(action.hard ? 'hard' : 'ordinary')
  }
}

function release() {
  pressing = false
  charge.cancel()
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
  if (/^Digit[1-5]$/.test(e.code)) select(Number(e.code.at(-1)) - 1)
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
  unlockSound()
  if (!locked() && !fallback) {
    try { await canvas.requestPointerLock() }
    catch { fallback = true }
    return
  }

  const hit = aim()
  const now = performance.now()
  const { target, point, inReach } = hit
  if (tool === 'spade' || tool === 'pick') {
    pressing = true
    begin(now, hit)
  }
  if (tool === 'rammer' && !stroke && inReach && target && target.tile >= 0 &&
      target.kind !== 'paved' && now >= road.ready.rammer) charge.press(now)
  if (tool === 'hands' && road.held !== null) {
    if (target && inReach && target.tile >= 0 && target.kind !== 'paved') {
      const { tile, index } = target
      if (!work({ tile, tool, target: 'slot', index })) feedback.reject(road.tiles[tile].bed, tile, index, now)
      return
    }
    const ray = camera.getForwardRay(camera.maxZ)
    const sight = point ?? ray.origin.add(ray.direction.scale(camera.maxZ))
    work({ tool, target: 'toss', from: camera.position, point: sight })
    return
  }
  if (!target || !inReach || !point) return
  const { tile, kind, index } = target
  if ((tool === 'billhook' || tool === 'hands') && kind === 'clump') work({ tile, tool: 'billhook', clump: index })
  if (tool !== 'hands') return
  if (kind === 'loose') work({ tool, target: kind, id: index })
  if (kind === 'exposed') work({ tool, target: kind, tile, id: index })
})
window.addEventListener('pointerup', e => {
  if (e.button === 2) drag = undefined
  if (e.button === 0) {
    pressing = false
    const now = performance.now()
    const held = charge.release(now, true)
    if (held !== undefined) begin(now, aim(), held)
  }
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
  outsideRocks(p, road.boulders)
}

window.addEventListener('resize', () => engine.resize())
let previous = performance.now()
engine.runRenderLoop(() => {
  const now = performance.now()
  const dt = Math.min(t.maxFrameMs, now - previous)
  feedback.restore()
  advance(road, now - previous)
  refresh()
  previous = now
  for (const stone of road.loose) moveLoose(loose.get(stone.id)!, stone)
  walk(dt / 1000)
  const auto = charge.release(now)
  if (auto !== undefined) begin(now, aim(), auto)
  if (stroke) {
    const age = now - stroke.start
    const dig = stroke.tool === 'spade', pick = stroke.tool === 'pick'
    if (!stroke.landed && age >= (dig ? t.digContactMs : pick ? t.pickContactMs : stroke.hard ? t.fastStrikeMs : t.strikeMs)) land(stroke, now)
    if (age >= (dig ? t.strokeMs : pick ? t.pickMs : stroke.hard ? t.fastBeatMs : t.ramBeatMs)) stroke = undefined
  }
  const hit = aim()
  if (pressing && !stroke) begin(now, hit)
  const holding = charge.age(now)
  effects.animate(now)
  announce(now)
  const cue = hud(road, tool, hit.target, hit.inReach, locked(), fallback, now, holding, hit.nearFeet)
  feedback.update(now, cue.highlight ? hit.mesh as ReturnType<typeof drawLoose> : undefined,
    cue.mark ? hit.position ?? undefined : undefined)
  const ready = cue.ready || !!stroke || holding !== undefined ? 1 : 0
  readyPose += clamp(ready - readyPose, -dt / t.poseMs, dt / t.poseMs)
  pose(tool, road.held, readyPose, swingAt(now - lastSwing), stroke && { ...stroke, age: now - stroke.start }, holding)
  const impact = Math.min(1, (now - jolt) / t.joltMs)
  camera.position.y = t.eye - t.jolt * Math.sin(impact * Math.PI * 2) * (1 - impact)
  scene.render()
})
