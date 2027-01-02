import {clearingWork} from './view/clearingWork.ts'
import {cutting} from './view/cutting.ts'
import {selection,sweep,type Sweep} from './rules/clearing.ts'
import {prepareLift} from './rules/joints.ts'
import {transfers} from './view/transfer.ts'
import {stock,offerLoad} from './rules/masonry.ts'
import {surveyView} from './view/survey.ts'
import {planned} from './rules/line.ts'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { PickWithRay } from '@babylonjs/core/Culling/ray'
import { Charge, repeat } from './rules/charge.ts'
import { heightAt, walkStep } from './rules/walking.ts'
import { tools } from './content.ts'
import { advance, apply, greenHit, start } from './rules/road.ts'
import type { Order } from './rules/road.ts'
import { tuning as t } from './tuning.ts'
import { surface } from './view/surface.ts'
import { fit, walkingSpeed, covered, pavedAt } from './rules/paving.ts'
import { sample } from './rules/bed.ts'
import type { Point } from './rules/bed.ts'
import { earth } from './view/work.ts'
import { rockScale } from './rules/supply.ts'
import { branches, scar, drawPaver, drawPlant, drawRock, drawEmbedded, drawLoose, moveLoose, landscape } from './view/land.ts'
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
const camera = new FreeCamera('eye', new Vector3(-3, t.eye, -3), scene)
camera.minZ = 0.05
camera.maxZ = 260
camera.fov = 1.24
camera.rotation.x = 0.31
const light = new HemisphericLight('day', new Vector3(-0.4, 1, -0.35), scene)
light.groundColor = new Color3(0.38, 0.42, 0.46)
const material = new StandardMaterial('plain', scene)
material.specularColor = Color3.Black()
const seed=/^#site-\d+$/.test(location.hash)?Number(location.hash.slice(6))>>>0:t.seed
const road = start(seed)
landscape(material,road)
const survey=surveyView(material,road,camera)
const updateSurface = surface(scene,road)
updateSurface()
const ground = road.plants.map((_,i)=>drawPlant(material,road,i))
const foliageMotion=cutting(material,road,ground)
const laid=new Map(road.paving.map(s=>[s.id,drawPaver(material,road,s)]))
const rocks = new Map(road.boulders.map(b => [b.first, drawRock(material, b)]))
const transfer=transfers(scene,road)
const pose = hands(camera, material)
const drawBlock=workshop(material,road),drawSand=sand(material,road)
drawBlock(false)
let angle=0
function rotate(direction:number){
  if(road.held===null || !road.slabs.has(road.held)) return false
  angle+=direction*t.turn
  return true
}

const {draw:drawBrush,meshes:brushMeshes}=branches(material,road)
const clearing=clearingWork(material,road,ground,brushMeshes)
const effects = earth(material, camera, road)
const feedback = cues(material, road)
function refresh(i:number) {
  for(const mesh of ground[i])mesh.dispose()
  ground[i]=drawPlant(material,road,i)
  for(const mesh of ground[i])mesh.computeWorldMatrix(true)
}
// Keep embedded meshes independent of ground chunk rebuilds. On the
// releasing stroke only the picking metadata and physics ownership change.
const embedded=new Map(road.buried.map(s=>[s.id,drawEmbedded(material,s,road)]))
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
let gathering:Point|undefined
let hammerAim:Vector3|undefined
const charge = new Charge()
let weight=1
let jolt = -Infinity
let shudder: { at:number, id:number } | undefined
let split: { at:number, id:number, hit:Vector3 } | undefined
let readyPose = 0
type Stroke = {
  plan?:Sweep,aimed?:number
  wedge?:{driving:boolean,across:boolean}
  from?: Point, velocity?: Point, glance?: boolean, wedged?:boolean, variation:number, kind:Target['kind'], holdMs: number, hard: boolean, contact?: Vector3,
  tool: 'spade' | 'rammer' | 'pick' | 'billhook' | 'hammer', normal?:Vector3, start: number, landed: boolean, first?: number, point: Point, distance: number
}
let stroke: Stroke | undefined
let swingNumber=0
let liftedAt=-Infinity
let focusId:number|undefined,prepareAt=Infinity
let lastSwing = -Infinity
window.addEventListener('pointercancel', reset)
const locked = () => document.pointerLockElement === canvas
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

function aim(preview=true) {
  // The pick alone sees through loose stones, even a full pile.
  // Triangle tolerance is relative to face size. On the long verge
  // triangles the default admits hits centimetres inside the trench.
  const ray = camera.getForwardRay(camera.maxZ)
  ray.epsilon = 1e-7
  survey.sync()
  const surveying=!!road.line.poles
  const freeHands=tool==='hands' && !road.stack.length && !road.armful.length && !road.block.carried
  let hit=PickWithRay(scene,ray,m=>{
    if(!m.isPickable||!m.isEnabled()||!m.isVisible)return false
    const k=m.metadata?.kind
    if(k==='pole')return freeHands && road.line.missing<0
    if(surveying&&!road.line.closed)return k==='ground'||(k==='gate'&&!road.line.nodes.length&&m.metadata.index===0)
    if(k==='gate')return false
    if(k==='tablet'&&road.line.accepted)return false
    if(k==='bundle'||k==='poles')return !surveying && (freeHands || (tool!=='hands'&&k==='poles'))
    return true
  })
  // Beyond hand reach the ground behind the pole still guides the cord.
  if(surveying && !road.line.closed && hit?.pickedMesh?.metadata?.kind==='pole' && hit.distance>t.reach){
    hit=PickWithRay(scene,ray,m=>m.isPickable && m.isEnabled() && m.isVisible && m.metadata?.kind==='ground')
  }
  if(tool==='pick' && hit?.pickedMesh?.metadata?.kind==='loose'){
    const beyond=PickWithRay(scene,ray,m=>m.isPickable && m.isEnabled() && m.isVisible && m.metadata?.kind!=='loose')
    if(beyond?.pickedMesh?.metadata?.kind==='boulder' && beyond.distance<=t.reach) hit=beyond
  }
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
    else if (target.kind==='ground' && !planned(road,point) && !cover(road,point)) target={kind:'open',index:0}
  }
  const distance = hit?.distance ?? Infinity
  const nearFeet = !!point && point.y < camera.position.y && distance <= t.reach &&
    Math.hypot(point.x - camera.position.x, point.z - camera.position.z) <= t.placeRadius
  const add=tool==='hands' && target?.kind==='loose' && distance<=t.reach && road.held!==null &&
    road.slabs.has(road.held) && road.slabs.has(target.index)
  const offer = preview && !add && target?.kind!=='block' && point && planned(road,point) && tool === 'hands' && road.held !== null && distance <= t.reach ? fit(road,point,angle) : undefined
  const proposal=target?.kind==='pole'?undefined:survey.target(point)
  const aimed=target?.kind==='clump'?target.index:undefined
  const plan=tool==='billhook'&&distance<=t.reach&&point?sweep(road.plants,point,camera.position,aimed):undefined
  return { plan, aimed, add, offer, target, point, proposal, distance, inReach: proposal?.near ?? (distance <= t.reach), nearFeet,
    mesh: hit?.pickedMesh, position, normal: () => hit?.getNormal(true,false) ?? Vector3.Up() }
}

function work(order: Order) {
  const removed = order.tool === 'hands' && order.target === 'paved'
    ? road.paving.find(p => p.id === order.id) : undefined
  const animate=order.tool==='hands'?transfer.before(order):undefined
  const roots=order.tool==='spade'?road.plants.filter(a=>a.crown||(a.stump&&!a.pried)):[]
  const puffs:Point[]=[]
  if (!apply(road, order, puffs)) return false
  animate?.()
  drawBrush(performance.now(),order.tool==='hands' && order.target==='discard'?Vector3.TransformCoordinates(new Vector3(0,-0.48,1.34),camera.getWorldMatrix()):undefined)
  for(const p of puffs) effects.puff(performance.now(),p,order.tool==='spade')
  if(order.tool==='hands' && (order.target==='loose' || removed)) angle=removed?.angle??0
  for (const stone of road.loose) if (!loose.has(stone.id)) {
    loose.set(stone.id, drawLoose(material,stone,road,embedded.get(stone.id)))
    embedded.delete(stone.id)
  }
  if (order.tool === 'pick' && order.first>=0) {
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
  if(order.tool==='hands' && (order.target==='plant'||order.target==='unplant'||order.target==='poles'||order.target==='leave'||order.target==='bundle'||order.target==='accept'))return true
  if (order.tool === 'hands') lastSwing = performance.now()
  if(removed)liftedAt=lastSwing
  if (order.tool === 'hands' && order.target === 'loose') {
    loose.get(order.id)?.dispose()
    loose.delete(order.id)
  }
  if (order.tool === 'hands' && order.target === 'pave') {
    const p = road.paving.at(-1)!
    laid.set(p.id,drawPaver(material,road,p))
    effects.puff(lastSwing,p,false)
  } else if(removed){
    laid.get(removed.id)?.dispose()
    laid.delete(removed.id)
  } else if(order.tool==='hands') {
    if(order.target==='pull')refresh(order.id)
  } else if('point' in order && order.point) {
    for(const s of road.paving)laid.get(s.id)!.position.y=(s.rise??0)-t.firmDepth+t.bedRise-road.slabs.get(s.id)!.height/2
    for(const a of roots)if(!a.crown&&(!a.stump||a.pried))refresh(road.plants.indexOf(a))
    if(order.tool!=='spade'&&order.tool!=='billhook')for(const [i,a] of road.plants.entries()){
      if(Math.abs(a.z-order.point.z)<1.5 && Math.abs(a.x-order.point.x)<1.5 && (order.tool!=='pick'||a.stump)) refresh(i)
    }
  }
  return true
}

function begin(now:number,hit:ReturnType<typeof aim>,holdMs=0){
  // Follow the next seam while held. Stop on turning away, reaching
  // too far or unloading.
  const b=road.block
  if(tool==='hands' && hammerAim && b.load!==null){
    const ray=camera.getForwardRay()
    if(Vector3.Dot(ray.direction,hammerAim)<0.985){hammerAim=undefined;pressing=false;return}
    else{
      const {seam,piece}=stock(road)
      const contact=new Vector3(seam.x,seam.y,seam.z)
      const distance=Vector3.Distance(camera.position,contact)
      if(distance>t.reach || stroke || now<road.ready.hammer) return
      stroke={tool:'hammer',kind:'block',wedge:{driving:!!b.crack,across:!!piece},holdMs:0,contact,normal:Vector3.Up(),variation:Math.sin(++swingNumber*2.43),
        hard:false,start:now,distance,landed:false,point:contact}
      return
    }
  }
  const {target,inReach,point,distance}=hit
  if(stroke || !target || !point || !inReach) return
  const name=tool==='hands'?'hammer':tool
  if(name==='hammer' && (target.kind!=='block' || road.block.load===null || road.held!==null)) return
  if(now<road.ready[name]) return
  // Follow the struck stem down to its base. Tall crowns otherwise
  // intercept the ray well before it reaches the trunk.
  if(tool!=='billhook' && target.kind==='clump' && hit.mesh){
    point.x=hit.mesh.position.x
    point.z=hit.mesh.position.z
  }
  const first=target.kind==='boulder'?target.index:-1
  stroke={tool:name,kind:target.kind,plan:hit.plan,aimed:hit.aimed,holdMs,first,contact:hit.position!,normal:hit.normal(),
    variation:Math.sin(++swingNumber*2.43),hard:name==='rammer' && greenHit(road,holdMs),
    start:now, distance,landed:false,point,velocity:{...velocity},from:{x:camera.position.x,z:camera.position.z}}
}

function land(action:Stroke,now:number){
  const {point,tool,start,kind}=action
  action.landed=true
  const hit=action.contact!,normal=action.normal!
  const count=road.loose.length,flights=road.soil.flights.length
  const ok=work(tool==='hammer'?{tool,timeMs:start,facing:{x:Math.sin(camera.rotation.y),z:Math.cos(camera.rotation.y)}}:
    tool==='pick'?{tool,first:action.first!,timeMs:start,point:{x:hit.x,y:hit.y,z:hit.z}}:
    tool==='billhook'?{tool,timeMs:start,point,from:action.from!,aimed:action.aimed}:
    tool==='rammer'?{tool,timeMs:start,holdMs:action.holdMs,point}:
    {tool,timeMs:start,point,from:action.from!,velocity:action.velocity})
  if(!ok) return
  jolt=now
  weight=tool==='rammer'?1.18:tool==='pick'?0.94:tool==='billhook'?0.22:0.48
  if(tool==='hammer'){effects.chips(now,hit,normal,true);return}
  const stone=kind==='boulder'||kind==='block'||kind==='loose'||kind==='paved'||kind==='sand'||kind==='exposed'
  const green=kind==='clump'||kind==='brush'||kind==='stump'
  const strong=tool==='rammer' && !stone && !green
  action.glance=stone || green || (tool==='spade' && road.soil.flights.length===flights)
  if(tool==='pick' && kind==='boulder'){
    const id=action.first!,rock=rocks.get(id)
    if(rock){
      scar(material,rock,hit,normal)
      shudder={id,at:now}
    }
    if(road.loose.length>count){
      action.wedged=true
      split={id:road.loose.at(-1)!.id,hit,at:now+t.pickStopMs}
    }
  }
  if(action.plan){
    const changed=new Set(action.plan.hits.map(h=>road.plants.indexOf(h.plant)))
    for(const i of changed)refresh(i)
    foliageMotion.impact(action.plan,now)
    if(changed.size||kind==='clump')return
  }
  if(green && kind==='clump'){
    const plant=ground.flat().find(m=>m.metadata.kind==='clump' && Math.hypot(m.position.x-point.x,m.position.z-point.z)<0.15)
    if(plant) feedback.knock(plant,now)
  }
  if(stone && tool==='pick') effects.chips(now,hit,normal)
  else if(stone || tool==='billhook' || kind==='open' || (tool==='spade' && action.glance))
    effects.mark(now,hit,stone,stone && tool==='billhook',normal)
  if(strong) effects.dust(now,hit,action.hard)
  if(tool==='spade' && !action.glance) effects.scatter(now,point,road.biteSeed)
  for(const m of road.impact){
    if(m.material==='rock' || m.material==='slab'){
      if(!stone) effects.mark(now,new Vector3(m.x,0.012,m.z),true,tool==='billhook',Vector3.Up())
    }else if(m.material!=='verge') effects.puff(now,m,tool==='pick')
  }
}

function letGo(){
  gathering=undefined
  if(road.dragging)apply(road,{tool:'hands',target:'release'})
}
function takeNext(now:number){
  if(!gathering||road.gatherWait>0)return
  const {pieces,refused}=selection(road,gathering,camera.position)
  if(!pieces.length){
    if(refused)clearing.refuse(refused.id,now)
    gathering=undefined
  }else work({tool:'hands',target:'gather',point:gathering,from:camera.position})
}
function release() {
  letGo()
  hammerAim=undefined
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
  if(road.line.poles)work({tool:'hands',target:'leave',point:camera.position})
  if(tool==='hands' && road.armful.length) work({tool,target:'discard',from:camera.position,point:camera.position})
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
  if(target?.kind==='tablet'&&inReach){
    if(work({tool:'hands',target:'accept'}))select(3)
    return
  }
  if(tool==='hands' && target?.kind==='pole' && inReach){
    if(!work({tool,target:'unplant',id:target.index}))survey.refuse(target.index,now)
    return
  }
  if(tool==='hands' && road.line.poles){
    if(point && hit.proposal?.legal && inReach)work({tool,target:'plant',point})
    else if(!road.line.nodes.length)survey.wrongStart()
    else if(road.line.closed)work({tool,target:'leave',point:camera.position})
    return
  }
  if(tool==='hands'&&inReach&&point&&target?.kind==='brush'&&!road.stack.length&&!road.block.carried){
    const piece=road.brush.find(a=>a.id===target.index)
    if(piece?.fall!==undefined){
      if(!apply(road,{tool,target:'drag',id:piece.id,from:camera.position}))clearing.refuse(piece.id,now)
    }else{
      gathering=point
      takeNext(now)
    }
    return
  }
  if(tool==='hands' && road.armful.length){
    work({tool,target:'discard',from:camera.position,point:point??camera.position.add(camera.getForwardRay().direction.scale(t.brushCast))})
    return
  }
  if(tool==='hands' && road.block.carried){
    if(point && inReach) work({tool,target:'set',point})
    return
  }
  if(tool==='hands' && inReach && target?.kind==='block'){
    if(road.held!==null){
      // Transform the sight line back through the slab's Q/E rotation.
      const yaw=camera.rotation.y+angle
      const facing={x:Math.sin(yaw),z:Math.cos(yaw)}
      if(work({tool,target:'load',facing}))angle=0
      else{
        const ids=offerLoad(road,facing)?.blockers??[]
        feedback.obstructed(now,ids.map(id=>loose.get(id)!).filter(Boolean))
        if(road.block.load!==null)feedback.obstructed(now,[hit.mesh as ReturnType<typeof drawLoose>])
      }
    }
    else if(road.block.load===null) work({tool,target:'block'})
    else {
      pressing=true
      hammerAim=camera.getForwardRay().direction.clone()
      begin(now, hit)
    }
    return
  }
  if (tool === 'spade' || tool === 'pick' || tool==='billhook') {
    pressing = true
    begin(now, hit)
  }
  if(tool==='rammer'){
    pressing=true
    if(!stroke && inReach && now>=road.ready.rammer) charge.press(now)
  }
  if (tool === 'hands' && road.held !== null) {
    if(hit.add && target){
      work({tool,target:'loose',id:target.index})
      return
    }
    if (hit.offer && point) {
      if (work({ tool, target: 'pave', point, angle })){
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
  if (tool !== 'hands') return
  if(kind==='poles')work({tool,target:'poles'})
  if(kind==='bundle')work({tool,target:'bundle',id:index})
  if(kind==='stump') work({tool,target:'pull',id:index})
  if (kind === 'loose' || kind === 'paved') work({ tool, target: kind, id: index })
  if (kind === 'exposed' && hit.mesh) feedback.knock(hit.mesh as ReturnType<typeof drawLoose>, now)
})
window.addEventListener('pointerup', e => {
  if (e.button === 2) drag = undefined
  if (e.button === 0) {
    letGo()
    pressing = false
    hammerAim=undefined
    if(stroke?.tool==='hammer' && !stroke.landed) stroke=undefined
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
  const delta={x:distance*(side*cos+forward*sin),z:distance*(forward*cos-side*sin)}
  if(road.dragging){
    apply(road,{tool:'hands',target:'haul',delta})
    p.x=road.dragging.feet.x
    p.z=road.dragging.feet.z
  }else walkStep(road,p,delta.x,delta.z)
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
  if(road.line.phase!=='work'){
    feedback.update(now,undefined,undefined,undefined)
    effects.animate(now)
    survey.end()
    scene.render()
    return
  }
  for (const stone of road.loose) moveLoose(loose.get(stone.id)!, stone)
  walk(dt / 1000)
  elevation+=(heightAt(road,camera.position)-elevation)*(1-Math.exp(-dt/t.eyeEaseMs))
  const impact = Math.min(1, (now - jolt) / t.joltMs)
  camera.position.y = t.eye + elevation - weight*t.jolt * Math.sin(impact * Math.PI * 2) * (1 - impact)
  drawBrush(now)
  takeNext(now)
  const auto = charge.release(now)
  if (auto !== undefined) begin(now, aim(), auto)
  if (stroke) {
    const age = now - stroke.start
    const dig = stroke.tool === 'spade', pick = stroke.tool === 'pick', hammer = stroke.tool === 'hammer'
    if (!stroke.landed && age >= (stroke.tool==='billhook'?t.hookContactMs:dig ? t.digContactMs : pick ? t.pickContactMs : hammer ? t.hammerContactMs : stroke.hard ? t.fastStrikeMs : t.strikeMs)) land(stroke, now)
    if (age >= (stroke.tool==='billhook'?t.hookMs:dig ? t.strokeMs : pick ? t.pickMs : hammer ? t.hammerMs : stroke.hard ? t.fastBeatMs : t.ramBeatMs)) stroke = undefined
  }
  updateSurface()
  drawSand(now)
  drawBlock(stroke?.tool==='hammer',stroke?.wedge&&!stroke.wedge.driving?now-stroke.start-t.hammerContactMs:Infinity)
  const hit = aim(now-liftedAt>=t.pickupMs*.2)
  const focus=tool==='hands'&&hit.inReach&&hit.target?.kind==='paved'&&road.held===null?hit.target.index:undefined
  if(focus!==focusId){
    focusId=focus
    prepareAt=now+120
  }else if(focus!==undefined && now>=prepareAt){
    prepareLift(road,focus)
    prepareAt=Infinity
  }
  survey.draw(hit.proposal,hit.inReach && hit.target?.kind==='pole'?hit.target.index:undefined,now)
  const next=repeat(pressing,!!stroke,tool,road.block.load!==null)
  if(next==='charge' && hit.inReach && now>=road.ready.rammer) charge.press(now)
  if(next==='swing') begin(now,hit)
  const holding = charge.age(now)
  effects.animate(now)
  const cue = hud(road, tool, hit.target, hit.inReach, locked(), fallback, !!hit.offer, holding, hit.nearFeet)
  feedback.update(now, cue.highlight ? hit.mesh as ReturnType<typeof drawLoose> : undefined,
    cue.mark ? hit.position ?? undefined : undefined, hit.offer)
  const ready = cue.ready || !!stroke || holding !== undefined ? 1 : 0
  readyPose += clamp(ready - readyPose, -dt / t.poseMs, dt / t.poseMs)
  pose(stroke?.tool==='hammer'?'hammer':tool, road, Math.hypot(velocity.x,velocity.z)*dt/1000, angle, readyPose, swingAt(now - lastSwing), stroke && { ...stroke, age: now - stroke.start }, holding)
  if(shudder){
    const rock=rocks.get(shudder.id)!
    const p=Math.min(1,(now-shudder.at)/t.shudderMs)
    rock.rotation.z=0.016*Math.sin(4*Math.PI*p)*(1-p)
    if(p===1) shudder=undefined
  }
  if(split){
    const mesh=loose.get(split.id)
    const p=clamp((now-split.at)/t.splitMs,0,1)
    if(mesh){
      mesh.position.copyFrom(Vector3.Lerp(split.hit,mesh.position,p))
      mesh.isVisible=now>=split.at
    }
    if(!mesh || p===1) split=undefined
  }
  // Body leads the rig. Restore the eye after drawing, so the lean
  // never changes the aim, footprint or walking direction.
  const age=stroke?now-stroke.start:0
  const contact=stroke?.tool==='spade'?t.digContactMs:stroke?.tool==='billhook'?t.hookContactMs:
    stroke?.tool==='pick'?t.pickContactMs:stroke?.tool==='hammer'?t.hammerContactMs:stroke?.hard?t.fastStrikeMs:t.strikeMs
  const braceAt=stroke?.plan?contact-t.hookSweepMs/2:contact
  const lead=stroke?Math.sin(Math.PI*Math.min(1,age/braceAt)):0
  const heave=tool==='hands' && !stroke?Math.sin(Math.PI*Math.min(1,(now-lastSwing)/t.swingMs)):0
  const brace=holding===undefined?0:Math.sin(Math.PI*Math.min(1,holding/t.liftMs))
  const dip=0.032*brace+lead*(stroke?.tool==='spade'?0.072:stroke?.tool==='hammer'?0.018:-0.033)+0.09*heave+
    (stroke?.tool==='rammer'?Math.sin(impact*Math.PI)*0.082:0)
  // Keep world up fixed. Even temporary roll makes FreeCamera cache a
  // pitch-dependent up vector which survives subsequent yaw changes.
  const eye=camera.position.y, pitch=camera.rotation.x
  camera.position.y=eye-dip
  camera.rotation.x=clamp(pitch+dip*0.44,-t.maxPitch,t.maxPitch)
  transfer.draw(now)
  clearing.draw(now,tool,hit.target,hit.inReach?hit.point:undefined,camera.position,gathering)
  foliageMotion.draw(now,stroke?(stroke.landed?undefined:stroke.plan):hit.plan)
  scene.render()
  camera.rotation.x=pitch
  clearing.restore()
  foliageMotion.restore()
  transfer.restore()
  camera.position.y=eye
})
