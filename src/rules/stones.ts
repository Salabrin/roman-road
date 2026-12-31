import { rockScale } from './supply.ts'
import type { Boulder } from './supply.ts'
import { Body, Box, ContactMaterial, Cylinder, GSSolver, Heightfield, Material, SAPBroadphase, Vec3, World } from 'cannon-es'
import { tuning as t } from '../tuning.ts'
import { heapScale, sample, stride } from './bed.ts'
import type { Point } from './bed.ts'
import type { Tile } from './road.ts'

const half = t.width / 2
const end = t.tiles * t.length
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
  #heaps = new Map<number, Body>()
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
    for (let i = 0; i < t.tiles; i++) this.#dirty.add(i)
  }

  // A bed may change under a pile. Rebuild only changed supports near
  // loose stones, and wake sleepers when their support is disturbed.
  changed(tile: number) {
    this.#dirty.add(tile)
    for (const body of this.#bodies.values()) {
      if (Math.abs(body.position.z - (tile + 0.5) * t.length) > t.length / 2 + t.stoneLength ||
          Math.abs(body.position.x) > half + t.stoneWidth) continue
      body.wakeUp()
      this.#active = true
    }
  }

  #support(id: number, tile: Tile) {
    if (!this.#dirty.delete(id)) return
    const old = this.#terrain.get(id)
    if (old) this.#world.removeBody(old)
    const body = new Body({ position: new Vec3(0, 0, (id + 0.5) * t.length) })
    if (!tile.bed.removed && !tile.bed.firmness.some(Boolean)) {
      body.addShape(new Box(new Vec3(half, 0.5, t.length / 2)), new Vec3(0, -0.5, 0))
    } else {
      // Heightfield uses local +Z for up. Rotate its rows toward road -Z.
      const data = Array.from({ length: stride }, (_, col) =>
        Array.from({ length: t.along + 1 }, (_, row) => tile.bed.heights[(t.along - row) * stride + col]))
      const field = new Heightfield(data, { elementSize: t.width / t.across })
      const rotation = body.quaternion.clone().setFromEuler(-Math.PI / 2, 0, 0)
      body.addShape(field, new Vec3(-half, 0, t.length / 2), rotation)
      const w = t.width / t.columns, d = t.length / Math.ceil(t.slots / t.columns)
      for (const [index, stone] of tile.slots.entries()) if (stone !== null) {
        body.addShape(new Box(new Vec3(w / 2, 0.5, d / 2)),
          new Vec3((index % t.columns + 0.5) * w - half, -0.46, (Math.floor(index / t.columns) + 0.5) * d - t.length / 2))
      }
      for (const s of tile.stones) if (s.place === 'exposed') {
        body.addShape(new Box(new Vec3(t.stoneWidth / 2, t.stoneHeight / 2, t.stoneLength / 2)),
          new Vec3(s.x, tile.bed.heights[sample(s)] + 0.055, s.z - t.length / 2))
      }
    }
    this.#world.addBody(body)
    this.#terrain.set(id, body)
  }

  // A single tapered static support per heap. Raise sleepers clear of
  // newly added soil before waking them, including a stack put there first.
  heap(tile: number, removed: number) {
    const old = this.#heaps.get(tile)
    if (old) this.#world.removeBody(old)
    const scale = heapScale(removed)
    const h = t.heapHeight * scale, r = t.heapWidth * scale / 2
    const z = (tile + 0.5) * t.length
    const heap = new Body({
      position: new Vec3(t.heapX, h / 2, z),
      shape: new Cylinder(r * 0.22, r * 1.08, h, 10),
    })
    this.#world.addBody(heap)
    this.#heaps.set(tile, heap)
    for (const body of this.#bodies.values()) {
      body.updateAABB()
      const { lowerBound: lo, upperBound: hi } = body.aabb
      const gap = Math.hypot(Math.max(lo.x - t.heapX, t.heapX - hi.x, 0), Math.max(lo.z - z, z - hi.z, 0))
      if (gap > r * 1.08) continue
      body.position.y += h - (old ? old.position.y * 2 : 0)
      body.aabbNeedsUpdate = true
      body.wakeUp()
      this.#active = true
    }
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
    // Shed off the road-facing edge, away from the dirt heaps.
    const x = Math.sign(b.x) * (t.boulderX + 0.68 * Math.sin(id * 2.4))
    const body = this.#release(id, x, z, t.boulderHeight * scale * 0.55)
    body.velocity.x = Math.sign(b.x) * (0.82 + 1.55 * Math.cos(id * 4.5))
    body.velocity.z = side * t.shedSpeed * (0.36 + 0.64 * ((id * 7) % 17) / 16)
    body.angularVelocity.x = side * 1.6
  }

  toss(id: number, from: Point, point: Point & { y: number }) {
    const dx = point.x - from.x, dz = point.z - from.z, dy = point.y - t.eye
    const distance = Math.hypot(dx, dy, dz)
    if (!(distance > 0 && Number.isFinite(distance))) return false
    // A steep downward sight line ends at the actual contact (including
    // an existing pile). Otherwise launch from the hands, even into sky.
    const place = dy < 0 && Math.hypot(dx, dz) <= t.placeRadius && distance <= t.reach
    const x = place ? point.x : from.x + t.tossOffset * dx / distance
    const z = place ? point.z : from.z + t.tossOffset * dz / distance
    if (Math.abs(x) > side - t.stoneWidth / 2 ||
        z < near + t.stoneLength / 2 || z > far - t.stoneLength / 2) return false
    const top = place ? point.y : t.tossHeight - t.stoneHeight / 2 - t.releaseGap
    const body = this.#release(id, x, z, top)
    if (!place) body.velocity.set(dx * t.tossSpeed / distance,
      t.tossLift + dy * t.tossSpeed / distance, dz * t.tossSpeed / distance)
    return true
  }

  #release(id: number, x: number, z: number, top: number) {
    const heap = this.#heaps.get(Math.floor(z / t.length))
    if (heap && Math.hypot(x - t.heapX, z - heap.position.z) < t.heapWidth / 2 + t.stoneLength / 2)
      top = Math.max(top, heap.position.y * 2)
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
    const y = top + t.stoneHeight / 2 + t.releaseGap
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

  advance(tiles: Tile[], elapsedMs: number, afterTick?: () => void) {
    if (!(elapsedMs > 0 && Number.isFinite(elapsedMs))) return
    this.#remainder += elapsedMs
    const ticks = Math.floor(this.#remainder / t.stepMs)
    this.#remainder -= ticks * t.stepMs
    if (!this.#active || !ticks) return
    for (let i = 0; i < ticks && this.#active; i++) {
      for (const body of this.#bodies.values()) {
        if (body.sleepState === Body.SLEEPING) continue
        const { x, z } = body.position
        if (Math.abs(x) > half + t.stoneLength) continue
        const tile = Math.floor(z / t.length)
        for (let j = tile - 1; j <= tile + 1; j++) if (tiles[j]) this.#support(j, tiles[j])
      }
      this.#world.step(t.stepMs / 1000)
      this.#active = this.loose.some(s => this.#bodies.get(s.id)!.sleepState !== Body.SLEEPING)
      if (afterTick) {
        this.#sync()
        afterTick()
      }
    }
    if (!afterTick) this.#sync()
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
