import { rockScale } from './supply.ts'
import type { Boulder } from './supply.ts'
import { Body, Box, ContactMaterial, Cylinder, GSSolver, Heightfield, Material, SAPBroadphase, Vec3, World } from 'cannon-es'
import { tuning as t } from '../tuning.ts'
import { rows, span, step, stride } from './bed.ts'
import type { Point, Embedded } from './bed.ts'
import { footprint } from './paving.ts'
import { columns, extent, soilIndex, apronRows } from './soil.ts'
import type { Road } from './road.ts'

const half = t.width / 2
const end = t.length
const radius = Math.sqrt(t.reach ** 2 - t.eye ** 2)
const side = t.walkX + radius + t.stoneWidth / 2
const near = t.walkStart - radius - t.stoneLength / 2
const far = end + t.walkPast + radius + t.stoneLength / 2

export type Loose = Point & {
  id: number, y: number, sleeping: boolean,
  rotation: { x: number, y: number, z: number, w: number }
}

// Only the rules own rigid bodies. The rest of the game reads plain poses.
// Cannon's single-argument step runs one step without consulting a clock.
export class Stones {
  readonly loose: Loose[] = []
  #world = new World({ gravity: new Vec3(0, -t.gravity, 0), allowSleep: true })
  #bodies = new Map<number, Body>()
  #terrain = new Map<number, Body>()
  #rocks = new Map<number, Body>()
  #soil?: Road['soil']
  #dirty = new Set<number>()
  #active = false
  #remainder = 0

  constructor() {
    const world = this.#world
    const solver = new GSSolver()
    solver.iterations = t.solverIterations
    world.solver = solver
    world.broadphase = new SAPBroadphase(world)
    world.defaultContactMaterial.friction = t.friction
    world.defaultContactMaterial.restitution = 0
    // Flat shoulders and approaches. Retain tumbling stones within the
    // reachable strip, even if a tall pile collapses at its outer edge.
    // An aimed centre can put half a box through a wall at release.
    // Correct that overlap gently so the solver cannot launch the stone.
    const wall = new Material()
    world.addContactMaterial(new ContactMaterial(wall, world.defaultMaterial, {
      friction: t.friction, restitution: 0, contactEquationRelaxation: t.wallRelaxation,
    }))
    const block = (x: number, y: number, z: number, w: number, h: number, d: number, material = wall) =>
      world.addBody(new Body({ material, position: new Vec3(x, y, z), shape: new Box(new Vec3(w / 2, h / 2, d / 2)) }))
    for (const sign of [-1, 1]) {
      block(sign * (half + side) / 2, -0.5, (far + near) / 2, side - half, 1, far - near, world.defaultMaterial)
      block(sign * (side + 0.5), 2, (far + near) / 2, 1, 6, far - near)
      block(sign * 7.2, 1.35, 2.6, 3.6, 2.7, 4)
      block(sign * 3.7, 5, end + 3, 2.9, 10, 2.9)
      block(sign * 5.2, 3, end + 4, 3.6, 6, 4)
    }
    block(0, -0.5, near / 2, t.width, 1, -near, world.defaultMaterial)
    block(0, -0.5, (far + end) / 2, t.width, 1, far - end, world.defaultMaterial)
    for (const z of [near - 0.5, far + 0.5]) block(0, 2, z, side * 2, 6, 1)
    for (let i = 0; i < t.along / rows; i++) this.#dirty.add(i)
  }

  // A bed may change under a pile. Rebuild only changed supports near
  // loose stones, and wake sleepers when their support is disturbed.
  changed(z: number, radius: number) {
    const first = Math.max(0, Math.floor((z - radius) / span))
    const last = Math.min(t.along / rows - 1, Math.floor((z + radius) / span))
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
    const margin = (columns-stride)/2
    // Leave the support under an already buried stone alone. Include the
    // adjoining samples so an interpolated flank cannot jack up its edge.
    const capped = new Set(Array.from(road.soil.supports.values(),a=>a.id))
    const masks = road.loose.filter(a=>capped.has(a.id) && Math.abs(a.z-center)<span).map(footprint)
    const height = (col:number,row:number) => {
        const z = (id+1)*rows-row, i=(z+apronRows)*columns+col
        const dirt = road.soil.depth[i]
        const bed = z<0 || z>t.along || col<margin || col>=margin+stride ? 0 : road.bed.heights[z*stride+col-margin]
        if (!dirt) return bed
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
    if(id>=0 && id<t.along/rows) field(margin,margin+stride-1,1)
    else field(margin,margin+stride-1,2)
    // Keep the existing flat collision boxes on untouched verges.
    if (road.soil.revisions[id+apronRows/rows]) {
      const reach=Math.ceil((side-half)/step/2)*2
      field(margin-reach,margin,2)
      field(margin+stride-1,margin+stride-1+reach,2)
    }
    for (const s of road.paving) if (Math.floor(s.z / span) === id)
      body.addShape(new Box(new Vec3(t.paverWidth / 2, 0.5, t.paverLength / 2)),
        new Vec3(s.x, -0.46, s.z - center))
    for (const s of road.buried) if (Math.floor(s.z / span) === id)
      body.addShape(new Box(new Vec3(t.stoneWidth / 2, t.stoneHeight / 2, t.stoneLength / 2)),
        new Vec3(s.x, s.y, s.z - center), body.quaternion.clone().setFromEuler(0, 0, s.tilt))
    this.#world.addBody(body)
    this.#terrain.set(id, body)
  }

  unearth(s: Embedded) {
    this.changed(s.z, t.stoneLength)
    const body = this.#release(s.id, s.x, s.z, s.y - t.stoneHeight / 2 - t.releaseGap)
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

  shed(b: Boulder, id: number) {
    // Alternate faces along the road. The release is clear of the rock,
    // then the normal stack and collision rules take over.
    const side = (b.capacity - b.remaining) % 2 ? -1 : 1
    const scale = rockScale(b)
    const z = b.z + side * (t.boulderRadius * scale + t.stoneLength / 2 + 0.03)
    // Shed off the road-facing edge, with seeded lateral variation.
    const x = Math.sign(b.x) * (t.boulderX + 0.68 * Math.sin(id * 2.4))
    const body = this.#release(id, x, z, t.boulderHeight * scale * 0.55)
    body.velocity.x = Math.sign(b.x) * (0.82 + 1.55 * Math.cos(id * 4.5))
    body.velocity.z = side * t.shedSpeed * (0.36 + 0.64 * ((id * 7) % 17) / 16)
    body.angularVelocity.x = side * 1.6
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
    const top = place ? point.y : elevation + t.tossHeight - t.stoneHeight / 2 - t.releaseGap
    const body = this.#release(id, x, z, top)
    if (!place) body.velocity.set(dx * t.tossSpeed / distance,
      t.tossLift + dy * t.tossSpeed / distance, dz * t.tossSpeed / distance)
    return true
  }

  #release(id: number, x: number, z: number, top: number, gap:number=t.releaseGap) {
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
      if (x + t.stoneWidth / 2 > lo.x && x - t.stoneWidth / 2 < hi.x &&
          z + t.stoneLength / 2 > lo.z && z - t.stoneLength / 2 < hi.z) top = Math.max(top, hi.y)
    }
    const y = top + t.stoneHeight / 2 + gap
    const body = new Body({
      mass: 1, material: this.#world.defaultMaterial, position: new Vec3(x, y, z),
      shape: new Box(new Vec3(t.stoneWidth / 2, t.stoneHeight / 2, t.stoneLength / 2)),
      angularDamping: t.angularDamping, linearDamping: t.linearDamping,
      sleepSpeedLimit: t.sleepSpeed, sleepTimeLimit: t.sleepSeconds,
    })
    this.#world.addBody(body)
    this.#bodies.set(id, body)
    this.loose.push({ id, x, y, z, sleeping: false, rotation: { x: 0, y: 0, z: 0, w: 1 } })
    this.#active = true
    return body
  }

  take(id: number) {
    const body = this.#bodies.get(id)
    if (!body) return false
    this.#world.removeBody(body)
    this.#bodies.delete(id)
    this.loose.splice(this.loose.findIndex(s => s.id === id), 1)
    // Wake the connected pile, including indirect supports. Distant
    // piles stay asleep when a stone is lifted elsewhere.
    const affected = new Set([body])
    for (const support of affected) {
      support.updateAABB()
      const bounds = support.aabb.clone()
      bounds.lowerBound.y -= t.stoneHeight / 2
      bounds.upperBound.y += t.stoneHeight / 2
      for (const other of this.#bodies.values()) {
        if (affected.has(other)) continue
        other.updateAABB()
        if (!bounds.overlaps(other.aabb)) continue
        other.wakeUp()
        affected.add(other)
      }
    }
    this.#active = this.loose.length > 0
    return true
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
      stone.sleeping = body.sleepState === Body.SLEEPING
    }
  }
}
