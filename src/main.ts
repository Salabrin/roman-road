import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { PickWithRay } from '@babylonjs/core/Culling/ray'
import { Charge } from './rules/charge.ts'
import { heightAt, walkStep } from './rules/walking.ts'
import { tools } from './content.ts'
import { advance, apply, greenHit, plantAt, plantScale, stoneAt, start } from './rules/road.ts'
import type { Order } from './rules/road.ts'
import { tuning as t } from './tuning.ts'
import { surface } from './view/surface.ts'
import { fit, walkingSpeed, covered, pavedAt } from './rules/paving.ts'
import { sample, inside, span } from './rules/bed.ts'
import type { Point } from './rules/bed.ts'
import { earth } from './view/work.ts'
import { rockScale } from './rules/supply.ts'
import { scar, drawGround, drawRock, drawLoose, moveLoose, landscape } from './view/land.ts'
import type { Target } from './view/land.ts'
import { hands, swingAt } from './view/hands.ts'
import { cover, buriedLoose } from './rules/soil.ts'
import { cues } from './view/feedback.ts'
import { workshop, sand } from './view/masonry.ts'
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
const updateSurface = surface(scene,road)
updateSurface()
const ground = Array.from(road.bed.revisions, (_, i) => drawGround(material, road, i))
const rocks = new Map(road.boulders.map(b => [b.first, drawRock(material, b)]))
const pose = hands(camera, material)
const drawBlock=workshop(material,road),drawSand=sand(material,road)
drawBlock(false)
let angle=0
function rotate(direction:number){
  if(road.held===null || !road.slabs.has(road.held)) return false
  angle+=direction*t.turn
  return true
}

const effects = earth(material, camera, road)
const feedback = cues(material, road)
function refresh(z?: number) {
  if (z === undefined) return
  const i = Math.floor(z/span)
  if (ground[i]) {
    for (const mesh of ground[i]) mesh.dispose()
    ground[i] = drawGround(material,road,i)
    for (const mesh of ground[i]) mesh.computeWorldMatrix(true)
  }
}
const loose = new Map(road.loose.map(s => [s.id, drawLoose(material,s,road)]))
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
let shudder: { at:number, id:number } | undefined
let split: { at:number, id:number, hit:Vector3 } | undefined
const sliding=new Map<number,number>()
let readyPose = 0
type Stroke = {
  from?: Point, velocity?: Point, glance?: boolean, obstacle?: ReturnType<typeof drawLoose>, holdMs: number, hard: boolean, contact?: Vector3,
  tool: 'spade' | 'rammer' | 'pick' | 'hammer', normal?:Vector3, start: number, landed: boolean, first?: number, point: Point, distance: number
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
  if (target && point) {
    if (target.kind==='paved') {
      const slab=pavedAt(road,point)
      if(slab && covered(road,slab)) {
        if(tool==='hands') target=undefined
        if(tool==='spade') target={kind:'ground',index:0}
      }
    } else if (target.kind==='loose' && tool==='hands' && buriedLoose(road,target.index)) target=undefined
    else if (target.kind==='ground' && !inside(point) && !(tool==='spade' && cover(road,point)>0)) target={kind:'open',index:0}
  }
  const distance = hit?.distance ?? Infinity
  const nearFeet = !!point && point.y < camera.position.y && distance <= t.reach &&
    Math.hypot(point.x - camera.position.x, point.z - camera.position.z) <= t.placeRadius
  const add=tool==='hands' && target?.kind==='loose' && distance<=t.reach && road.held!==null &&
    road.slabs.has(road.held) && road.slabs.has(target.index)
  const offer = !add && target?.kind!=='block' && point && inside(point) && tool === 'hands' && road.held !== null && distance <= t.reach ? fit(road,point,angle) : undefined
  return { add, offer, target, point, distance, inReach: distance <= t.reach, nearFeet,
    mesh: hit?.pickedMesh, position, normal: () => hit?.getNormal(true,false) ?? Vector3.Up() }
}

function work(order: Order) {
  const removed = order.tool === 'hands' && order.target === 'paved'
    ? road.paving.find(p => p.id === order.id) : undefined
  const plant=order.tool==='billhook'?road.plants[order.clump]:undefined
  const size=plant?plantScale(plant):0
  const puffs:Point[]=[]
  if (!apply(road, order, puffs)) return false
  if(plant) effects.cutPlant(performance.now(),plant,size)
  for(const p of puffs) effects.puff(performance.now(),p,order.tool==='spade')
  if(order.tool==='hands' && (order.target==='loose' || removed)) angle=removed?.angle??0
  for (const stone of road.loose) if (!loose.has(stone.id)) {
    loose.set(stone.id, drawLoose(material,stone,road))
    if(order.tool==='hammer') sliding.set(stone.id,performance.now())
    if (order.tool === 'spade') refresh(stone.z)
  }
  if (order.tool === 'pick') {
    const id = order.first
    const rock=rocks.get(id)!
    const b = road.boulders.find(b => b.first === id)
    if (b) rock.scaling.setAll(rockScale(b))
    else {
      rock.dispose()
      rocks.delete(id)
    }
    return true
  }
  if (order.tool === 'billhook' || order.tool === 'hands') lastSwing = performance.now()
  if (order.tool === 'hands' && order.target === 'loose') {
    loose.get(order.id)?.dispose()
    loose.delete(order.id)
  }
  if (order.tool === 'hands' && order.target === 'pave') {
    const p = road.paving.at(-1)!
    refresh(p.z)
    effects.puff(lastSwing,p,false)
  } else refresh(order.tool === 'billhook' ? road.plants[order.clump].z : removed?.z)
  return true
}

function begin(now: number, hit: ReturnType<typeof aim>, holdMs = 0) {
  const { target, inReach, point, distance } = hit
  if (stroke || !target || !point || !inReach) return
  if ((tool === 'pick' && target.kind === 'boulder' && now >= road.ready.pick) ||
      (tool === 'hands' && target.kind === 'block' && road.block.load!==null && road.held===null && now >= road.ready.hammer)) {
    stroke = { tool:tool==='hands'?'hammer':tool, first: target.index, start: now, distance, point, contact: hit.position!, normal:hit.normal(),
      landed: false, hard: false, holdMs: 0 }
    return
  }
  if (target.kind==='block' || target.kind==='sand' || (tool !== 'spade' && tool !== 'rammer')) return
  const dirt = tool==='spade' && cover(road,point)>0
  if (now < road.ready[tool] || (!inside(point) && !dirt) || target.kind === 'paved') return
  const root = target.kind === 'clump' ? target.index : plantAt(road, point)
  const stone = dirt ? undefined : target.kind === 'loose' || target.kind === 'exposed' ? target.index : stoneAt(road,point)?.id
  const obstacle = root >= 0 ? ground.flat().find(m => m.metadata.kind === 'clump' && m.metadata.index === root)
    : stone === undefined ? undefined : loose.get(stone) ??
      ground.flat().find(m => m.metadata.kind === 'exposed' && m.metadata.index === stone)
  stroke = { tool, holdMs, hard: tool === 'rammer' && greenHit(road, holdMs), start: now,
    distance, landed: false, point, velocity:{...velocity}, from: {x:camera.position.x,z:camera.position.z}, glance: !!obstacle, obstacle }
}

function land(action: Stroke, now: number) {
  const { point, tool, start } = action
  action.landed = true
  if (tool === 'pick' || tool === 'hammer') {
    const id=action.first!, hit=action.contact!, normal=action.normal!
    if (tool==='pick') {
      const count=road.loose.length
      if(!work({tool,first:id,timeMs:start,point:{x:hit.x,y:hit.y,z:hit.z}})) return
      const rock=rocks.get(id)
      if(rock){
        scar(material,rock,hit,normal)
        shudder={id,at:now}
      }
      if(road.loose.length>count) split={id:road.loose.at(-1)!.id,hit,at:now}
      jolt=now
    } else if(!work({tool,facing:{x:Math.sin(camera.rotation.y),z:Math.cos(camera.rotation.y)},timeMs:start})) return
    effects.chips(now,hit,normal)
    return
  }
  if (action.obstacle) {
    feedback.knock(action.obstacle, now)
    return
  }
  const i = sample(point)
  const hard = tool==='rammer' ? road.bed.firmness[i]===1 :
    !cover(road,point) && !pavedAt(road,point) && road.bed.depth[i]>=t.firmDepth
  const moved = tool === 'spade'
    ? work({ tool, point, timeMs: start, from: action.from!, velocity:action.velocity })
    : work({ tool, point, timeMs: start, holdMs: action.holdMs })
  if (hard || !moved) {
    action.glance = true
  }
  if (tool === 'spade') {
    if (moved) effects.scatter(now,point,road.biteSeed)
  } else if (!action.glance) {
    effects.dust(now, new Vector3(point.x, road.bed.heights[i], point.z), action.hard)
    if (action.hard) jolt = now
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
  if(road.block.carried && !work({tool:'hands',target:'set',point:camera.position})) return
  if (tool==='hands' && road.held!==null) {
    const {x,z}=camera.position
    work({tool:'hands',target:'pile',point:{x,z}})
  }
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
  if (e.code==='KeyQ' || e.code==='KeyE') rotate(e.code==='KeyQ'?1:-1)
  if (/^Digit[1-5]$/.test(e.code)) select(Number(e.code.at(-1)) - 1)
})
window.addEventListener('keyup', e => keys.delete(e.code))
canvas.addEventListener('wheel', e => {
  e.preventDefault()
  if(rotate(-Math.sign(e.deltaY))) return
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
  const now = performance.now()
  const { target, point, inReach } = hit
  if(tool==='hands' && road.block.carried){
    if(point && inReach) work({tool,target:'set',point})
    return
  }
  if(tool==='hands' && inReach && target?.kind==='block'){
    if(road.held!==null) work({tool,target:'load'})
    else if(road.block.load===null) work({tool,target:'block'})
    else {
      pressing=true
      begin(now, hit)
    }
    return
  }
  if (tool === 'spade' || tool === 'pick') {
    pressing = true
    begin(now, hit)
  }
  if (tool === 'rammer' && !stroke && inReach && target && point && inside(point) &&
      target.kind !== 'paved' && now >= road.ready.rammer) charge.press(now)
  if (tool === 'hands' && road.held !== null) {
    if(hit.add && target){
      work({tool,target:'loose',id:target.index})
      return
    }
    if (hit.offer && point) {
      if (work({ tool, target: 'pave', point, angle })){
        for(const p of hit.offer.waste) effects.chips(now,new Vector3(p.x,0,p.z),Vector3.Up())
        angle=0
      }else if(hit.offer.reason==='rough') lastSwing=now
      return
    }
    const ray = camera.getForwardRay(camera.maxZ)
    const sight = point ?? ray.origin.add(ray.direction.scale(camera.maxZ))
    if(work({ tool, target: 'toss', from: camera.position, point: sight })) angle=0
    return
  }
  if (!target || !inReach || !point) return
  const { kind, index } = target
  if ((tool === 'billhook' || tool === 'hands') && kind === 'clump') work({ tool: 'billhook', clump: index })
  if (tool !== 'hands') return
  if (kind === 'loose' || kind === 'paved') work({ tool, target: kind, id: index })
  if (kind === 'exposed' && hit.mesh) feedback.knock(hit.mesh as ReturnType<typeof drawLoose>, now)
})
window.addEventListener('pointerup', e => {
  if (e.button === 2) drag = undefined
  if (e.button === 0) {
    pressing = false
    if(stroke?.tool==='hammer') stroke=undefined
    const now = performance.now()
    const held = charge.release(now, true)
    if (held !== undefined) begin(now, aim(), held)
  }
})

const velocity = { x:0, z:0 }
let speed: number = t.speed
function walk(seconds: number) {
  speed = walkingSpeed(road,camera.position,speed,seconds*1000)
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'))
  const side = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
  velocity.x = velocity.z = 0
  if ((!forward && !side) || !seconds) return
  const distance = speed * seconds / Math.hypot(forward, side)
  const cos = Math.cos(camera.rotation.y), sin = Math.sin(camera.rotation.y)
  const p = camera.position
  const { x,z }=p
  walkStep(road,p,distance*(side*cos+forward*sin),distance*(forward*cos-side*sin))
  velocity.x=(p.x-x)/seconds
  velocity.z=(p.z-z)/seconds
  feedback.step(p,camera.rotation.y)
}

window.addEventListener('resize', () => engine.resize())
let elevation=heightAt(road,camera.position)
let previous = performance.now()
engine.runRenderLoop(() => {
  const now = performance.now()
  const dt = Math.min(t.maxFrameMs, now - previous)
  feedback.restore()
  advance(road, now - previous)
  previous = now
  for (const stone of road.loose) moveLoose(loose.get(stone.id)!, stone)
  walk(dt / 1000)
  elevation+=(heightAt(road,camera.position)-elevation)*(1-Math.exp(-dt/t.eyeEaseMs))
  const impact = Math.min(1, (now - jolt) / t.joltMs)
  camera.position.y = t.eye + elevation - t.jolt * Math.sin(impact * Math.PI * 2) * (1 - impact)
  const auto = charge.release(now)
  if (auto !== undefined) begin(now, aim(), auto)
  if (stroke) {
    const age = now - stroke.start
    const dig = stroke.tool === 'spade', pick = stroke.tool === 'pick', hammer = stroke.tool === 'hammer'
    if (!stroke.landed && age >= (dig ? t.digContactMs : pick ? t.pickContactMs : hammer ? t.hammerContactMs : stroke.hard ? t.fastStrikeMs : t.strikeMs)) land(stroke, now)
    if (age >= (dig ? t.strokeMs : pick ? t.pickMs : hammer ? t.hammerMs : stroke.hard ? t.fastBeatMs : t.ramBeatMs)) stroke = undefined
  }
  updateSurface()
  drawSand(now)
  drawBlock(stroke?.tool==='hammer')
  const hit = aim()
  if (pressing && !stroke) begin(now, hit)
  const holding = charge.age(now)
  effects.animate(now)
  const cue = hud(road, tool, hit.target, hit.inReach, locked(), fallback, !!hit.offer, holding, hit.nearFeet)
  feedback.update(now, cue.highlight ? hit.mesh as ReturnType<typeof drawLoose> : undefined,
    cue.mark ? hit.position ?? undefined : undefined, hit.offer)
  const ready = cue.ready || !!stroke || holding !== undefined ? 1 : 0
  readyPose += clamp(ready - readyPose, -dt / t.poseMs, dt / t.poseMs)
  pose(stroke?.tool==='hammer'?'hammer':tool, road, angle, readyPose, swingAt(now - lastSwing), stroke && { ...stroke, age: now - stroke.start }, holding)
  if(shudder){
    const rock=rocks.get(shudder.id)!
    const p=Math.min(1,(now-shudder.at)/t.shudderMs)
    rock.rotation.z=0.016*Math.sin(4*Math.PI*p)*(1-p)
    if(p===1) shudder=undefined
  }
  for(const [id,start] of sliding){
    const mesh=loose.get(id),p=Math.min(1,(now-start)/t.splitMs)
    if(!mesh || p===1) sliding.delete(id)
    else {
      const b=road.block
      mesh.position.copyFrom(Vector3.Lerp(new Vector3(b.x,b.y+t.blockHeight+0.08,b.z),mesh.position,p))
      mesh.isPickable=false
    }
    if(mesh && p===1) mesh.isPickable=true
  }
  if(split){
    const mesh=loose.get(split.id)
    const p=Math.min(1,(now-split.at)/t.splitMs)
    if(mesh){
      mesh.position.copyFrom(Vector3.Lerp(split.hit,mesh.position,p))
      mesh.scaling.setAll(0.46+0.54*p)
    }
    if(!mesh || p===1) split=undefined
  }
  scene.render()
})
