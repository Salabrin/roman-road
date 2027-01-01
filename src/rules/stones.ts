import { rockScale } from './supply.ts'
import type { Boulder } from './supply.ts'
import { Body, Box, ConvexPolyhedron, ContactMaterial, Cylinder, GSSolver, Heightfield, Material, SAPBroadphase, Vec3, World } from 'cannon-es'
import { tuning as t } from '../tuning.ts'
import { rows, span, step, stride } from './bed.ts'
import type { Point, Embedded } from './bed.ts'
import { dimensions, roughHeight, type Slab, type RawBlock } from './polygon.ts'
import { sandAt } from './joints.ts'
import { footprint } from './paving.ts'
import { columns, extent, soilIndex, apronRows } from './soil.ts'
import type { Road } from './road.ts'

const half = extent
const end = t.length
const radius = Math.sqrt(t.reach ** 2 - t.eye ** 2)
const side = t.walkX + radius + t.stoneWidth / 2
const near = t.walkStart - radius - t.stoneLength / 2
const far = end + t.walkPast + radius + t.stoneLength / 2

export type Loose = Point & {
  id: number, vertices?:Point[], speed?:number, y: number, height: number, width:number, length:number, sleeping: boolean,
  rotation: { x: number, y: number, z: number, w: number }
}

function prism(vertices:Point[],height:number){
  const n=vertices.length,ids=vertices.map((_,i)=>i)
  return new ConvexPolyhedron({
    vertices:[-1,1].flatMap(sign=>vertices.map(p=>new Vec3(p.x,sign*height/2,p.z))),
    faces:[ids,ids.map(i=>n+i).reverse(),...ids.map(i=>{
      const j=(i+1)%n
      return [i,i+n,j+n,j]
    })],
  })
}

// Only the rules own rigid bodies. The rest of the game reads plain poses.
// Cannon's single-argument step runs one step without consulting a clock.
export class Stones {
  readonly loose: Loose[] = []
  readonly raw=new Map<number,RawBlock>()
  // Soil below the dig limit already contains this body. Leave its
  // pocket in the collision surface until it is picked up.
  #sockets=new Map<number,Embedded & {halfX:number,halfZ:number}>()
  readonly slabs=new Map<number,Slab>()
  #block?:Body
  #world = new World({ gravity: new Vec3(0, -t.gravity, 0), allowSleep: true })
  #bodies = new Map<number, Body>()
  #terrain = new Map<number, Body>()
  #rocks = new Map<number, Body>()
  #soil?: Road['soil']
  #dirty = new Set<number>()
  #active = false
  #remainder = 0

  #seed:number
  constructor(seed:number,houses:(Point & {h:number})[]) {
    this.#seed=seed
    const world = this.#world
    const solver = new GSSolver()
    solver.iterations = t.solverIterations
    world.solver = solver
    world.broadphase = new SAPBroadphase(world)
    world.defaultContactMaterial.friction = t.friction
    world.defaultContactMaterial.restitution = 0
    // An aimed centre can put half a box through a wall at release.
    // Correct that overlap gently so the solver cannot launch the stone.
    const wall = new Material()
    world.addContactMaterial(new ContactMaterial(wall, world.defaultMaterial, {
      friction: t.friction, restitution: 0, contactEquationRelaxation: t.wallRelaxation,
    }))
    const block = (x: number, y: number, z: number, w: number, h: number, d: number, material = wall) =>
      world.addBody(new Body({ material, position: new Vec3(x, y, z), shape: new Box(new Vec3(w / 2, h / 2, d / 2)) }))
    for (const sign of [-1, 1]) {
      block(sign * (side + 0.5), 2, (far + near) / 2, 1, 6, far - near)
    }
    for(const h of houses)block(h.x,h.h/2,h.z,3.6,h.h,4)
    for (const z of [near - 0.5, far + 0.5]) block(0, 2, z, side * 2, 6, 1)
    for (let i = -apronRows/rows; i < (t.along+apronRows) / rows; i++) this.#dirty.add(i)
  }

  // A bed may change under a pile. Rebuild only changed supports near
  // loose stones, and wake sleepers when their support is disturbed.
  changed(z: number, radius: number) {
    const first = Math.max(-apronRows/rows, Math.floor((z - radius) / span))
    const last = Math.min((t.along+apronRows) / rows - 1, Math.floor((z + radius) / span))
    for (let i = first; i <= last; i++) this.#dirty.add(i)
    for (const body of this.#bodies.values()) {
      if (Math.abs(body.position.z - z) > radius + t.stoneLength ||
          Math.abs(body.position.x) > half + t.stoneWidth) continue
      body.wakeUp()
      this.#active = true
    }
  }

  #support(id: number, road: Road) {
    if (!this.#dirty.delete(id)) return
    const old = this.#terrain.get(id)
    if (old) this.#world.removeBody(old)
    const center = (id + 0.5) * span
    const body = new Body({ position: new Vec3(0, 0, center) })
    // Leave the support under an already buried stone alone. Include the
    // adjoining samples so an interpolated flank cannot jack up its edge.
    const capped = new Set(Array.from(road.soil.supports.values(),a=>a.id))
    const masks = road.loose.filter(a=>capped.has(a.id) && Math.abs(a.z-center)<span).map(footprint)
    const pockets=Array.from(this.#sockets.values()).filter(a=>Math.abs(a.z-center)<span)
    const height = (col:number,row:number) => {
        const z = (id+1)*rows-row, i=(z+apronRows)*columns+col
        for(const a of pockets){
          const dx=col*step-extent-a.x,dz=z*step-a.z
          // Allow a sample on either side for interpolation at the wall.
          if(Math.abs(dx)<a.halfX+step && Math.abs(dz)<a.halfZ+step)
            return a.y+(dx*Math.sin(a.tilt)-a.height/2)/Math.cos(a.tilt)
        }
        const dirt = road.soil.depth[i]
        const bed = road.bed.heights[i]
        if (!dirt) return sandAt(road,{x:col*step-extent,z:z*step}) ? -t.firmDepth+t.bedRise : bed
        const cap = road.soil.supports.get(i)
        if (cap) return bed+cap.under
        if (masks.some(mask=>mask({x:col*step-extent,z:z*step},step,step))) return bed
        return road.soil.base[i]+dirt
    }
    const rotation = body.quaternion.clone().setFromEuler(-Math.PI / 2, 0, 0)
    function field(first:number,last:number,skip:number) {
      const data=Array.from({length:1+(last-first)/skip},(_,col)=>
        Array.from({length:1+rows/skip},(_,row)=>height(first+col*skip,row*skip)))
      const shape=new Heightfield(data,{elementSize:step*skip})
      body.addShape(shape,new Vec3(first*step-extent,0,span/2),rotation)
    }
    const band=id+apronRows/rows
    if(!pockets.length&&!road.bed.revisions[band]&&!road.soil.revisions[band]){
      body.addShape(new Box(new Vec3(extent,.5,span/2)),new Vec3(0,-.5,0))
    }else{
      for(let first=0;first<stride-1;first+=rows){
        let flat=true, worked=false
        for(let c=first;c<=first+rows&&!worked;c++)for(let j=0;j<=rows;j++){
          const i=(band*rows+j)*stride+c
          if(road.bed.heights[i]){flat=false;worked=true;break}
          if(road.soil.depth[i])flat=false
        }
        if(pockets.some(a=>Math.abs(a.x-(first*step-extent+span/2))<span/2+t.slabMax)){
          flat=false
          worked=true
        }
        if(flat)body.addShape(new Box(new Vec3(span/2,.5,span/2)),new Vec3(first*step-extent+span/2,-.5,0))
        else field(first,first+rows,worked?1:2)
      }
    }
    for (const s of road.paving) if (Math.floor(s.z / span) === id)
      body.addShape(prism(s.vertices.map(v=>({x:v.x-s.x,z:v.z-s.z})),t.bedRise),
        new Vec3(s.x,-t.firmDepth+t.bedRise/2+(s.rise??0),s.z-center))
    for (const s of road.buried) if (Math.floor(s.z / span) === id)
      body.addShape(prism(s.vertices,s.height),
        new Vec3(s.x, s.y, s.z - center), body.quaternion.clone().setFromEuler(0, 0, s.tilt))
    this.#world.addBody(body)
    this.#terrain.set(id, body)
  }

  block(p?:Point & {y:number}){
    if(this.#block){
      this.#world.removeBody(this.#block)
      this.#wakePile(this.#block)
      this.#block=undefined
    }
    if(!p) return
    this.#block=new Body({position:new Vec3(p.x,p.y+t.blockHeight/2,p.z),
      shape:new Box(new Vec3(t.blockWidth/2,t.blockHeight/2,t.blockWidth/2))})
    this.#world.addBody(this.#block)
  }

  unearth(s: Embedded) {
    this.changed(s.z, t.stoneLength)
    const {width,length}=dimensions(s.vertices)
    this.#sockets.set(s.id,{...s,halfX:width/2+Math.abs(Math.sin(s.tilt))*s.height/2,halfZ:length/2})
    const body=this.#spawn(s.id,s.x,s.y,s.z,width,length,s.height,s.vertices)
    body.quaternion.setFromEuler(0, 0, s.tilt)
    body.aabbNeedsUpdate = true
    this.#sync()
  }

  soilChanged(id: number) {
    this.#dirty.add(id)
  }

  rock(b: Boulder) {
    const old = this.#rocks.get(b.first)
    if (old) {
      this.#world.removeBody(old)
      this.#rocks.delete(b.first)
      for (const body of this.#bodies.values()) {
        if (Math.hypot(body.position.x - b.x, body.position.z - b.z) > t.boulderRadius + t.stoneLength) continue
        body.wakeUp()
        this.#active = true
      }
    }
    if (!b.remaining) return
    const scale = rockScale(b)
    const h = t.boulderHeight * scale, r = t.boulderRadius * scale
    const rock = new Body({ position: new Vec3(b.x, h / 2, b.z),
      shape: new Cylinder(r * 0.72, r, h, 9) })
    this.#rocks.set(b.first, rock)
    this.#world.addBody(rock)
  }

  shed(b: Boulder, id: number, hit?: Point & {y:number}) {
    // Project the impact out just far enough to clear the shrinking
    // collider. Drift along the face so successive blocks can fall clear.
    const scale = rockScale(b)
    const dx = hit ? hit.x-b.x : 0, dz = hit ? hit.z-b.z : id%2 ? 1 : -1
    const d = Math.hypot(dx,dz)
    const nx = d ? dx/d : -Math.sign(b.x), nz = d ? dz/d : 0
    const clearance = Math.max(t.stoneLength,Math.abs(nx)*t.stoneWidth+Math.abs(nz)*t.stoneLength)/2
    const radius = t.boulderRadius*scale + clearance + 0.01
    const base = Math.max(0,(hit?.y ?? t.boulderHeight*scale/2)-this.#height(id)/2)
    const body = this.#release(id,b.x+nx*radius,b.z+nz*radius,base,0.01)
    const drift = t.shedSpread*Math.sin(id*2.4)
    body.velocity.set(nx*t.shedSpeed-nz*drift,0.35,nz*t.shedSpeed+nx*drift)
    body.angularVelocity.set(nz,0,-nx)
  }

  part(id:number,p:Point,base:number,tip:boolean){
    const {vertices,height}=this.slabs.get(id)!
    const {width,length}=dimensions(vertices)
    const angle=tip?-Math.PI/2-.04:0
    const support=tip?Math.max(...vertices.map(v=>v.x))*-Math.sin(angle)+height*Math.abs(Math.cos(angle))/2:height/2
    // Start just clear of the support. No linear or angular impulse.
    for(const other of this.#bodies.values()){
      other.updateAABB()
      const {upperBound:hi,lowerBound:lo}=other.aabb,dx=tip?height/2+.02:width/2
      if(p.x+dx>lo.x&&p.x-dx<hi.x&&p.z+length/2>lo.z&&p.z-length/2<hi.z && tip)base=Math.max(base,hi.y)
    }
    const body=this.#spawn(id,p.x,base+support+.003,p.z,width,length,height,vertices)
    body.quaternion.setFromEuler(0,0,angle)
    body.aabbNeedsUpdate=true
    this.#sync()
  }

  putDown(id:number,p:Point,base:number) {
    this.#release(id,p.x,p.z,base,0.025)
  }

  toss(id: number, from: Point, point: Point & { y: number }, elevation=0) {
    const dx = point.x - from.x, dz = point.z - from.z, dy = point.y - t.eye - elevation
    const distance = Math.hypot(dx, dy, dz)
    if (!(distance > 0 && Number.isFinite(distance))) return false
    // A steep downward sight line ends at the actual contact (including
    // an existing pile). Otherwise launch from the hands, even into sky.
    const place = dy < 0 && Math.hypot(dx, dz) <= t.placeRadius && distance <= t.reach
    const x = place ? point.x : from.x + t.tossOffset * dx / distance
    const z = place ? point.z : from.z + t.tossOffset * dz / distance
    if (Math.abs(x) > side - t.stoneWidth / 2 ||
        z < near + t.stoneLength / 2 || z > far - t.stoneLength / 2) return false
    const top = place ? point.y : elevation + t.tossHeight - (this.slabs.get(id)?.height ?? this.#height(id)) / 2 - t.releaseGap
    const body = this.#release(id, x, z, top)
    if (!place) body.velocity.set(dx * t.tossSpeed / distance,
      t.tossLift + dy * t.tossSpeed / distance, dz * t.tossSpeed / distance)
    return true
  }

  #height(id:number){
    return this.raw.get(id)?.height??roughHeight(this.#seed,id)
  }

  #release(id: number, x: number, z: number, top: number, gap:number=t.releaseGap) {
    const piece=this.slabs.get(id)??this.raw.get(id)
    const {width,length}=piece?dimensions(piece.vertices):{width:t.stoneWidth,length:t.stoneLength}
    const block=this.#block?.position
    if(block && Math.abs(x-block.x)<(width+t.blockWidth)/2 && Math.abs(z-block.z)<(length+t.blockWidth)/2)
      top=Math.max(top,block.y+t.blockHeight/2)
    if (this.#soil && Math.abs(x)<=extent && z>=-t.apron && z<=end+t.apron) {
      const i = soilIndex({x,z})
      if (this.#soil.depth[i]) top=Math.max(top,this.#soil.base[i]+this.#soil.depth[i])
    }
    for (const rock of this.#rocks.values()) {
      const dist = Math.hypot(x - rock.position.x, z - rock.position.z)
      if (dist < t.boulderRadius * (2 * rock.position.y / t.boulderHeight) + t.stoneLength / 2) top = Math.max(top, rock.position.y * 2)
    }
    // Keep X and Z exact. Start above the highest overlapping body so
    // release never injects energy by spawning inside another stone.
    for (const body of this.#bodies.values()) {
      body.updateAABB()
      const { lowerBound: lo, upperBound: hi } = body.aabb
      if (x + width / 2 > lo.x && x - width / 2 < hi.x &&
          z + length / 2 > lo.z && z - length / 2 < hi.z) top = Math.max(top, hi.y)
    }
    const height = piece?.height ?? this.#height(id)
    return this.#spawn(id,x,top+height/2+gap,z,width,length,height,piece?.vertices)
  }

  #spawn(id:number,x:number,y:number,z:number,width:number,length:number,height:number,vertices?:Point[]){
    const body = new Body({
      mass: 1, material: this.#world.defaultMaterial, position: new Vec3(x, y, z),
      shape: vertices ? prism(vertices,height) : new Box(new Vec3(width/2,height/2,length/2)),
      angularDamping: t.angularDamping, linearDamping: t.linearDamping,
      sleepSpeedLimit: t.sleepSpeed, sleepTimeLimit: t.sleepSeconds,
    })
    this.#world.addBody(body)
    this.#bodies.set(id, body)
    this.loose.push({ id, x, y, z, vertices, speed:0, height, width, length, sleeping: false, rotation: { x: 0, y: 0, z: 0, w: 1 } })
    this.#active = true
    return body
  }

  jostle(id:number,p:Point,ram:boolean) {
    const b=this.#bodies.get(id)
    if(!b) return
    const angle=Math.atan2(b.position.x-p.x,b.position.z-p.z)
    const speed=t.rockKick*(ram?0.45:1)
    b.wakeUp()
    b.velocity.set(speed*Math.sin(angle),ram?-speed:speed,speed*Math.cos(angle))
    this.#active=true
  }

  take(id: number) {
    const body = this.#bodies.get(id)
    if (!body) return false
    this.#world.removeBody(body)
    this.#bodies.delete(id)
    const socket=this.#sockets.get(id)
    if(socket){this.#sockets.delete(id);this.changed(socket.z,t.slabMax)}
    this.loose.splice(this.loose.findIndex(s => s.id === id), 1)
    this.#wakePile(body)
    return true
  }

  #wakePile(body: Body) {
    // Wake the connected pile, including indirect supports. Distant
    // piles stay asleep when a stone is lifted elsewhere.
    const affected = new Set([body])
    for (const support of affected) {
      support.updateAABB()
      const bounds = support.aabb.clone()
      bounds.lowerBound.y -= t.seamsPerBlock*t.layersMax*t.bedRise/2
      bounds.upperBound.y += t.seamsPerBlock*t.layersMax*t.bedRise/2
      for (const other of this.#bodies.values()) {
        if (affected.has(other)) continue
        other.updateAABB()
        if (!bounds.overlaps(other.aabb)) continue
        other.wakeUp()
        affected.add(other)
      }
    }
    this.#active = this.loose.length > 0
  }

  advance(road: Road, elapsedMs: number) {
    if (!(elapsedMs > 0 && Number.isFinite(elapsedMs))) return
    this.#soil=road.soil
    this.#remainder += elapsedMs
    const ticks = Math.floor(this.#remainder / t.stepMs)
    this.#remainder -= ticks * t.stepMs
    if (!this.#active || !ticks) return
    for (let i = 0; i < ticks && this.#active; i++) {
      for (const body of this.#bodies.values()) {
        if (body.sleepState === Body.SLEEPING) continue
        const { x, z } = body.position
        if (Math.abs(x) > (road.soil.landed ? extent : half) + t.stoneLength) continue
        const id = Math.floor(z / span)
        for (let j = id - 1; j <= id + 1; j++) this.#support(j, road)
      }
      this.#world.step(t.stepMs / 1000)
      this.#active = this.loose.some(s => this.#bodies.get(s.id)!.sleepState !== Body.SLEEPING)
    }
    this.#sync()
  }

  #sync() {
    for (const stone of this.loose) {
      const body = this.#bodies.get(stone.id)!
      Object.assign(stone, body.position)
      Object.assign(stone.rotation, body.quaternion)
      stone.speed=body.velocity.length()
      stone.sleeping = body.sleepState === Body.SLEEPING
    }
  }
}
