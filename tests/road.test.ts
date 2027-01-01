import { Charge } from '../src/rules/charge.ts'
import { expect, test } from 'vitest'
import { advance, apply, scatter, start } from '../src/rules/road.ts'
import type { Order, Road } from '../src/rules/road.ts'
import { area, update, type Point, cells, sample, patch, step, stride, wedge, slump, makeGround } from '../src/rules/bed.ts'
import { tuning as t } from '../src/tuning.ts'
import { outsideRocks, rockScale } from '../src/rules/supply.ts'
import { heightAt, walkStep } from "../src/rules/walking.ts"
import { readiness, fit, footprint, pavedAt, pavedLength, walkingSpeed, covered } from '../src/rules/paving.ts'
import { ground, cover, soilIndex, extent, launch, columns, points as samples } from '../src/rules/soil.ts'
import { player } from '../scripts/player.ts'

const points = [0.9, 2.7].flatMap(z => [-1.6, 0, 1.6].map(x => ({ x, z })))
const cycle = t.ramBeatMs
const dig = (timeMs = 0, point = points[0]): Order => ({ tool: 'spade', point, from: { x: point.x, z: point.z-1 }, timeMs })
const pound = (timeMs = 0, point = points[0], holdMs = 0): Order => ({ tool: 'rammer', point, timeMs, holdMs })
const pave = (point = points[0]): Order => ({ tool: 'hands', target: 'pave', point })
const take = (id: number): Order => ({ tool: 'hands', target: 'loose', id })
const drop = (x: number, z: number, y = 0): Order => ({ tool: 'hands', target: 'toss', from: { x, z }, point: { x, y, z } })
const mine = (first: number, timeMs: number): Order => ({ tool: 'pick', first, timeMs })
function play(road: Road, orders: Order[]) {
  for (const order of orders) expect(apply(road, order), JSON.stringify(order)).toBe(true)
}

test('every bed point is in reach from a walkable stance at the deepest level', () => {
  // Stand 0.4 toward the middle along the road, looking almost straight down.
  const offset = 0.4
  expect(Math.atan2(t.eye + t.firmDepth, offset)).toBeLessThan(t.maxPitch)
  expect(Math.hypot(t.eye + t.firmDepth, offset)).toBeLessThan(t.reach)
  expect(t.width / 2).toBeLessThan(t.walkX)
  expect(t.walkStart).toBeLessThan(0)
  expect(t.walkPast).toBeGreaterThanOrEqual(0)
  expect(offset).toBeLessThan(t.length / 2)
})

// A controlled source for stack, throw and sleep tests, independent of geology.
function stock(seed = 42) {
  const road = start(seed)
  function lift(id: number) {
    road.physics.toss(id, { x: 3, z: 0 }, { x: 3, z: 0, y: 0 })
    return take(id)
  }
  return { road, lift }
}

test('release falls, settles on the shoulder and sleeps until picked up', () => {
  const { road, lift } = stock()
  expect(apply(road, drop(3, 1))).toBe(false)
  play(road, [lift(0)])
  for (const bad of [take(1), pave(), drop(0, NaN), drop(50, 1)]) expect(apply(road, bad)).toBe(false)
  play(road, [drop(-3.21, 1.634)])
  const stone = road.loose[0]
  const initial = stone.y
  expect(stone.x).toBe(-3.21)
  expect(stone.z).toBe(1.634)
  advance(road, 100)
  expect(stone.y).toBeLessThan(initial)
  expect(stone.y).toBeGreaterThan(t.stoneHeight / 2)
  advance(road, 2000)
  expect(stone.y).toBeCloseTo(t.stoneHeight / 2, 3)
  expect(stone.sleeping).toBe(true)
  const rest = structuredClone(stone)
  advance(road, 60000)
  expect(stone).toEqual(rest)
  play(road, [take(0)])
  expect(road.held).toBe(0)
  expect(road.loose).toEqual([])
})

test('a drop against a house or at the reach limit does not launch the stone', () => {
  for (const [x, z] of [[5.39, 1], [8.02, 8], [0, -9.02]]) {
    const { road, lift } = stock()
    play(road, [lift(0), drop(x, z)])
    advance(road, 3000)
    const stone = road.loose[0]
    expect(stone.sleeping).toBe(true)
    expect(Math.hypot(stone.x - x, stone.z - z)).toBeLessThan(1)
  }
})

test('same seed and orders replay the exact pile, removal and fall across different frame batches', () => {
  function replay(batched: boolean) {
    const { road, lift } = stock(3)
    const settle = () => {
      if (batched) advance(road, 2000)
      else for (let i = 0; i < 50; i++) {
        advance(road, 17)
        advance(road, 23)
      }
      expect(road.loose.every(s => s.sleeping)).toBe(true)
    }
    for (let i = 0; i < 4; i++) {
      play(road, [lift(i), drop(3.1, 1.8, i * t.stoneHeight)])
      settle()
      expect(road.loose[i].y).toBeCloseTo((i + 0.5) * t.stoneHeight, 2)
    }
    const pile = structuredClone(road.loose)
    play(road, [take(1)])
    settle()
    expect(road.loose[1].id).toBe(2)
    expect(road.loose[1].y).toBeCloseTo(1.5 * t.stoneHeight, 2)
    play(road, [drop(-3, 1), take(0)])
    settle()
    expect(road.loose[0].y).toBeCloseTo(t.stoneHeight / 2, 2)
    return { pile, settled: road.loose }
  }
  expect(replay(true)).toEqual(replay(false))
})

test('an off-centre release tips off a stack instead of snapping to a place', () => {
  const { road, lift } = stock()
  play(road, [lift(0), drop(3.2, 1)])
  advance(road, 1500)
  play(road, [lift(1), drop(3.69, 1, t.stoneHeight)])
  advance(road, 3000)
  const upper = road.loose[1]
  expect(Math.abs(upper.rotation.z)).toBeGreaterThan(0.1)
  expect(upper.y).toBeLessThan(t.stoneHeight)
  expect(upper.sleeping).toBe(true)
})

test('level toss follows sight in a low arc, lands near 1.5 m and replays exactly', () => {
  function run() {
    const { road, lift } = stock()
    play(road, [lift(0), { tool: 'hands', target: 'toss', from: { x: 3, z: 6 },
      point: { x: 9, y: t.eye, z: 14 } }])
    const stone = road.loose[0]
    const height = stone.y
    advance(road, 70)
    expect(stone.y).toBeGreaterThan(height)
    expect(stone.y).toBeLessThan(t.eye)
    for (let i = 0; i < 100 && stone.y > t.stoneHeight / 2; i++) advance(road, 10)
    expect(stone.y).toBeLessThanOrEqual(t.stoneHeight / 2)
    expect(Math.abs(Math.hypot(stone.x - 3, stone.z - 6) - 1.5)).toBeLessThan(0.12)
    expect((stone.x - 3) / (stone.z - 6)).toBeCloseTo(0.75, 2)
    advance(road, 3000)
    expect(stone.sleeping).toBe(true)
    return stone
  }
  expect(run()).toEqual(run())
})

test('looking down places beside the feet, including on top of a previous stone', () => {
  const { road, lift } = stock()
  for (let id = 0; id < 2; id++) {
    play(road, [lift(id), { tool: 'hands', target: 'toss', from: { x: 3, z: 0.9 },
      point: { x: 3, y: id * t.stoneHeight, z: 1 } }])
    advance(road, 2000)
    const stone = road.loose[id]
    expect(Math.hypot(stone.x - 3, stone.z - 0.9)).toBeLessThan(0.15)
    expect(stone.y).toBeCloseTo((id + 0.5) * t.stoneHeight, 2)
  }
})

function soilTotal(r:Road) {
  return r.soil.depth.reduce((sum,d)=>sum+d*step**2,0)+r.soil.flights.reduce((sum,f)=>sum+f.volume,0)
}

test('toss onto settled verge soil stays supported above the original verge',()=>{
  const {road:r,lift}=stock()
  player(r).clear(4)
  const p={x:-1,z:2}
  play(r,[{tool:'spade',from:{x:0,z:2},point:p,timeMs:0}])
  advance(r,2000)
  const q={x:-3.8,z:2}
  expect(cover(r,q)).toBeGreaterThan(0)
  play(r,[lift(500),drop(q.x,q.z,cover(r,q))])
  advance(r,4000)
  expect(r.loose[0].sleeping).toBe(true)
  expect(cover(r,r.loose[0])).toBeGreaterThan(0)
  expect(r.loose[0].y).toBeGreaterThan(0.17)
})

test('seeded green moves on each blow, a tap, miss and full bar all do ordinary work', () => {
  function blows(seed: number, green: boolean) {
    const road = start(seed)
    player(road).clear(4)
    const bed = road.bed
    const zones = [road.green]
    const work = []
    const holds = [0, 50, t.meterMs, t.meterMs + 250]
    for (const [i, point] of [points[0], points[2], points[3], points[5]].entries()) {
      expect(road.green).toBeGreaterThan(0.5)
      expect(road.green + t.zoneWidth).toBeLessThan(1)
      const good = (road.green + t.zoneWidth / 2) * t.meterMs
      play(road, [pound(i * cycle, point, green ? good : holds[i])])
      work.push(bed.firmness[sample(point)])
      expect(Math.abs(road.green-zones.at(-1)!)).toBeGreaterThanOrEqual(t.zoneShift-1e-10)
      zones.push(road.green)
    }
    return { zones, work }
  }
  const plain = blows(42, false)
  const hard = blows(42, true)
  expect(plain.work).toEqual([0.5, 0.5, 0.5, 0.5])
  expect(hard.work).toEqual(plain.work.map(v => v * t.greenPower))
  expect(hard.work[0]).toBeGreaterThan(plain.work[0])
  expect(plain.zones).toEqual(hard.zones)
  expect(plain.zones).not.toEqual(blows(13, false).zones)
})
test('a horizontal throw at a worked verge remains reachable',()=>{
  const {road,lift}=stock()
  player(road).prepare(0,4.8)
  play(road,[lift(500),{tool:'hands',target:'toss',from:{x:-2.95,z:2.4},point:{x:-8,y:t.eye,z:2.4}}])
  advance(road,4000)
  expect(road.loose.at(-1)!.sleeping).toBe(true)
  play(road,[take(500)])
})

test('a full bar releases once, late mouse-up cannot repeat it and early release still works', () => {
  const bar = new Charge()
  bar.press(100)
  expect(bar.release(100 + t.meterMs - 1)).toBeUndefined()
  expect(bar.release(100 + t.meterMs)).toBe(t.meterMs)
  expect(bar.release(3000)).toBeUndefined()
  expect(bar.release(3100, true)).toBeUndefined()
  bar.press(3200)
  expect(bar.release(3520, true)).toBe(320)
  expect(bar.release(5000)).toBeUndefined()
})

const seeds = [0, 1, 13, 42, 123456789, 0xffffffff]
test('pick rhythm, depletion and exact replay of ordinary loose stones', () => {
  function run() {
    const road = start(42)
    const layout = structuredClone(road.boulders)
    const b = road.boulders[0]
    let ms = 0
    for (let i = 1; i <= b.capacity * t.chipsPerStone; i++) {
      play(road, [mine(b.first, ms)])
      expect(apply(road, mine(b.first, ms + t.pickMs - 1))).toBe(false)
      expect(road.loose.length).toBe(Math.floor(i / t.chipsPerStone))
      advance(road, t.pickMs)
      ms += t.pickMs
    }
    expect(road.boulders.includes(b)).toBe(false)
    expect(apply(road, mine(b.first, ms))).toBe(false)
    advance(road, 4000)
    const loose = structuredClone(road.loose)
    expect(loose.every(s => s.sleeping)).toBe(true)
    play(road, [take(loose[0].id), drop(3.2, -1)])
    advance(road, 2500)
    expect(road.loose.at(-1)!.id).toBe(loose[0].id)
    return { layout, loose }
  }
  expect(run()).toEqual(run())
})

test('the boulder supports a loose stone and releases it as it shrinks away', () => {
  const { road, lift } = stock()
  const b = road.boulders[0]
  play(road, [lift(0), drop(b.x, b.z)])
  advance(road, 2000)
  expect(road.loose[0].y).toBeCloseTo(t.boulderHeight + t.stoneHeight / 2, 2)
  while (b.remaining) {
    play(road, [mine(b.first, road.ready.pick)])
    advance(road, t.pickMs)
    if (!b.hits) play(road, [take(b.nextStone - 1), drop(-3.1, 2 + b.remaining)])
  }
  advance(road, 2000)
  expect(road.loose[0].y).toBeCloseTo(t.stoneHeight / 2, 2)
})

test('walking into an outcrop stops at its shrinking edge and no other object', () => {
  const road = start(42)
  for (const rock of road.boulders) {
    const sign = Math.sign(rock.x)
    const p = { x: sign * 2, z: rock.z }
    for (let i = 0; i < 12; i++) {
      p.x += sign * t.speed * t.maxFrameMs / 1000
      outsideRocks(p, road.boulders)
      expect(Math.abs(p.x - rock.x)).toBeGreaterThanOrEqual(t.boulderRadius * rockScale(rock))
    }
    expect(Math.abs(p.x)).toBeCloseTo(Math.abs(rock.x) - t.boulderRadius - t.playerRadius)
  }
  const p = { x: -t.boulderX, z: t.length / 2 }
  outsideRocks(p, road.boulders)
  expect(p).toEqual({ x: -t.boulderX, z: t.length / 2 })
})

test('a stone at the face cannot stop mining and a depleted outcrop cannot stop walking', () => {
  const { road, lift } = stock(), b = road.boulders[0]
  play(road, [lift(0), drop(b.x - t.boulderRadius - 0.42, b.z)])
  advance(road, 1500)
  while (b.remaining) play(road, [mine(b.first, road.ready.pick)])
  expect(road.loose).toHaveLength(b.capacity + 1)
  const p = { x: b.x, z: b.z }
  outsideRocks(p, road.boulders)
  expect(p.x).toBe(b.x)
})


for (const seed of seeds) {
  test('total, local counts and continuous prefix supply ' + seed, () => {
    const r = start(seed)
    const need = t.width * t.length / (t.paverWidth * t.paverLength)
    for (let i = 0; i < t.length / t.supplySpan; i++) {
      const n = r.buried.filter(s => Math.floor(s.z / t.supplySpan) === i).length
      expect(n).toBeGreaterThanOrEqual(1)
      expect(n).toBeLessThanOrEqual(4)
    }
    const sources = [...r.buried.map(s => ({ z: s.z, count: 1 })),
      ...r.boulders.map(b => ({ z: b.z, count: b.capacity }))].sort((a,b) => a.z - b.z)
    let total = 0
    // The worst case is immediately before each discrete source comes into range.
    for (const s of sources) {
      expect(total).toBeGreaterThanOrEqual(Math.ceil((s.z - t.lookAhead) / t.paverLength) * 3)
      total += s.count
    }
    expect(total).toBeGreaterThanOrEqual(Math.ceil(need * 1.1 - 1e-8))
    expect(total).toBeLessThanOrEqual(Math.floor(need * 1.15))
    expect(r.boulders.every(b=>Math.abs(b.x)>t.width/2+t.boulderRadius)).toBe(true)
  })
}

test('snap to edges and neighbours, free aim, lift and correct a stranded gap', () => {
  const road = start(42), bot = player(road)
  bot.prepare(0, 7.2)
  bot.lay({ x: 0.4, z: 1.24 })
  const s = road.paving[0]
  expect(s).toMatchObject({ x: 0.4, z: 1.24 })
  play(road, [{ tool: 'hands', target: 'paved', id: s.id }, pave({ x: -1.7, z: 1.02 })])
  bot.lay({ x: 0.13, z: 0.84 })
  bot.lay({ x: 1.51, z: 1.01 })
  bot.lay({ x: 0.06, z: 2.61 })
  expect(road.paving[0].id).toBe(s.id)
  for (let i = 0; i < 3; i++) {
    expect(road.paving[i].x).toBeCloseTo((i - 1) * t.paverWidth)
    expect(road.paving[i].z).toBe(t.paverLength / 2)
  }
  expect(road.paving[3].z - road.paving[1].z).toBeCloseTo(t.paverLength)
})

test('all refusals retain the stone, small traces allowed, deep bump refused', () => {
  const { road } = stock()
  const p = points[1]
  holdPaver(road,500)
  const reject = (q: typeof p, why: string) => {
    expect(fit(road,q).reason).toBe(why)
    expect(apply(road, pave(q))).toBe(false)
    expect(road.held).toBe(500)
  }
  reject({x:0,z:-1}, 'edge')
  reject({x:2,z:1}, 'edge')
  reject(p, 'plant')
  player(road).clear(3)
  reject(p, 'shallow')
  player(road).prepare(0,1.8,false)
  reject(p, 'loose')
  player(road).prepare(0,1.8)
  road.physics.toss(501,p,{...p,y:0})
  reject(p, 'stone')
  road.physics.take(501)
  const i = sample(p)
  road.bed.firmness[i] = 0
  expect(fit(road,p).reason).toBeUndefined()
  road.bed.depth[i+1] = t.firmDepth - 0.081
  reject(p, 'shallow')
  road.bed.depth[i+1] = t.firmDepth
  road.bed.depth[i+1] -= 0.049
  play(road,[pave(p),{tool:'hands',target:'paved',id:500}])
  expect(road.bed.firmness[i]).toBe(1)
  expect(road.bed.depth[i+1]).toBe(t.firmDepth)
  expect(road.bed.heights[i+1]).toBe(-t.firmDepth)
  road.paving.push({...p,id:502})
  reject(p, 'overlap')
})

test('stone blocks cutting and early lift, exposes gradually, settles, then leaves diggable soil', () => {
  function run(batched: boolean) {
    const r = start(42), s = r.buried[0], i = sample(s)
    player(r).clear(5)
    play(r,[dig(0,s)])
    const depth = r.bed.depth[i]
    expect(depth).toBeLessThan(t.firmDepth)
    expect(apply(r,take(s.id))).toBe(false)
    expect(apply(r,dig(t.strokeMs,s))).toBe(false)
    const around = [-0.4,0.4].flatMap(dx => [-0.27,0.27].map(dz => ({x:s.x+dx,z:s.z+dz})))
    for (const point of around) play(r,[dig(r.ready.spade,point)])
    expect(s.exposure).toBeGreaterThan(0.2)
    expect(r.bed.depth[i]).toBe(depth)
    for (const point of [...around,{x:s.x,z:s.z-0.4},{x:s.x,z:s.z+0.4}]) {
      if (!r.loose.length) apply(r,dig(r.ready.spade,point))
    }
    expect(r.loose[0].id).toBe(s.id)
    expect(r.physics.blows(s.id)).toBe(0)
    expect(s.exposure).toBeGreaterThanOrEqual(t.releaseShare)
    if (batched) advance(r,3000)
    else for(let j=0;j<100;j++) advance(r,30)
    const pose = structuredClone(r.loose[0])
    expect(pose.sleeping).toBe(true)
    expect(r.bed.depth[i]).toBe(depth)
    play(r,[take(s.id),dig(r.ready.spade,s)])
    expect(r.bed.depth[i]).toBe(t.firmDepth)
    return {pose, bed:r.bed.heights, green:r.green}
  }
  expect(run(true)).toEqual(run(false))
})

test('plant protection and scatter limit', () => {
  expect(() => scatter(()=>0,2,0,100,0,[])).toThrow(RangeError)
  const road=start(42), a=road.plants[1]
  expect(a.cuts).toBe(2)
  play(road,[{tool:'billhook',clump:1}])
  expect(apply(road,dig(0,a))).toBe(false)
  play(road,[dig(0,{x:a.x-0.8,z:a.z})])
  expect(road.bed.depth[sample(a)]).toBe(0)
  play(road,[{tool:'billhook',clump:1},dig(t.strokeMs,a)])
  expect(road.bed.depth[sample(a)]).toBeGreaterThan(0)
  expect(apply(road,{tool:'billhook',clump:1})).toBe(false)
})

test('local strokes respect cooldown, edges, roots, depth and firmness independently', () => {
  const r=start(42)
  player(r).clear(t.length)
  const { depth, heights, firmness } = r.bed
  for (const p of [{x:-2.4,z:0},{x:2.4,z:t.length},{x:0,z:4.8}]) {
    const i=sample(p)
    const before=heights[i]
    play(r,[pound(r.ready.rammer,p)])
    expect(heights[i]).toBeLessThan(before)
    expect(depth[i]).toBe(0)
    expect(firmness[i]).toBe(0.5)
    expect(apply(r,pound(r.ready.rammer-1,p))).toBe(false)
    for(let n=0;n<5;n++) apply(r,dig(r.ready.spade,p))
    expect(depth[i]).toBe(t.firmDepth)
    expect(apply(r,dig(r.ready.spade-1,p))).toBe(false)
    expect(firmness[i]).toBe(0)
    play(r,[pound(r.ready.rammer,p),pound(r.ready.rammer+cycle,p)])
    expect(heights[i]).toBe(-t.firmDepth)
  }
  expect(firmness[sample({x:0,z:7})]).toBe(0)
  expect(soilTotal(r)).toBeGreaterThan(0)
  expect(apply(r,dig(r.ready.spade,{x:2.41,z:8}))).toBe(false)
})

test('the entire supply can sleep without drifting', { timeout: 30000 }, () => {
  const road = start(42)
  const count = road.buried.length + road.boulders.reduce((n,b) => n+b.remaining,0)
  for (let i=0;i<count;i++) {
    const x = i%2 ? 3 : -3, z = Math.floor(i/2)+0.6
    road.physics.toss(i+500,{x,z},{x,y:0,z})
  }
  advance(road, 5000)
  expect(road.loose.length).toBe(count)
  expect(road.loose.every(s => s.sleeping)).toBe(true)
  const rest = structuredClone(road.loose)
  advance(road,60000)
  expect(road.loose).toEqual(rest)
})

test('a loose stone masks both tools until lifted and repeated digging leaves the floor intact', () => {
  const r = start(42), p = points[1]
  player(r).clear(4)
  r.physics.toss(500,p,{...p,y:0})
  advance(r,3000)
  expect(apply(r,dig(0,p))).toBe(false)
  expect(apply(r,pound(0,p))).toBe(false)
  play(r,[take(500)])
  for(let i=0;i<10;i++) apply(r,dig(i*t.strokeMs,p))
  patch(p,0.16,0.16,i => expect(r.bed.depth[i]).toBe(t.firmDepth))
})

test('a slightly offset independent row can be lifted and reconnected without overlap', () => {
  const r = start(42), bot = player(r)
  bot.prepare(0,9)
  bot.lay({x:0,z:0.9})
  bot.lay({x:0,z:4.49984})
  expect(fit(r,{x:0,z:2.7}).reason).toBe('overlap')
  const id = r.paving[1].id
  play(r,[{tool:'hands',target:'paved',id},pave({x:0,z:2.7})])
  bot.lay({x:0,z:4.49984})
  expect(r.paving[1].id).toBe(id)
  expect(r.paving[2].z).toBeCloseTo(4.5)
})

test('a directional ragged cut moves only its own soil and two strokes reach the floor', () => {
  const road = start(42)
  player(road).clear(4)
  const p = points[1]
  const {bed} = road
  const outlines = []
  const volume = () => bed.depth.reduce((total,d,i) => total + d*area(i),0)
  for (let k=0;k<2;k++) {
    const before = bed.depth.slice()
    play(road,[dig(k*t.strokeMs,p)])
    const cut = wedge(p,{x:p.x,z:p.z-1},road.biteSeed)
    const changed = []
    for(const [i,q] of cells.entries()) {
      if(bed.depth[i] > before[i]) {
        expect(cut(q)).toBeGreaterThan(0)
        changed.push(i)
      }
    }
    expect(changed.length).toBeGreaterThan(50)
    outlines.push(changed)
    if(!k) {
      expect(bed.depth[sample(p)]).toBeLessThan(t.firmDepth)
      expect(bed.depth[sample({x:0,z:1.2})]).toBeGreaterThan(bed.depth[sample({x:0,z:0.6})])
      expect(bed.depth.some(d=>d<0)).toBe(true)
    }
    expect(volume()).toBeCloseTo(soilTotal(road),9)
    advance(road,t.strokeMs)
    expect(volume()).toBeCloseTo(soilTotal(road),9)
  }
  expect(bed.depth[sample(p)]).toBe(t.firmDepth)
  expect(outlines[0]).not.toEqual(outlines[1])
})

test('slump is local, conserves soil at the verge and settles within the loose angle across time batches', () => {
  function run(batch: boolean) {
    const r = start(1)
    r.plants.length = r.buried.length = 0
    const p = {x:-2.34,z:0.08}
    play(r,[dig(0,p),dig(t.strokeMs,p)])
    const { bed } = r
    const before = bed.depth.slice()
    if (batch) advance(r,1200)
    else for(let n=0;n<30;n++) {advance(r,23);advance(r,17)}
    expect(bed.active.size).toBe(0)
    expect(bed.depth).not.toEqual(before)
    expect(bed.depth.reduce((a,d,i)=>a+d*area(i),0)).toBeCloseTo(soilTotal(r),9)
    patch(p,1.2,1.2,(i,q)=>{
      if (Math.hypot(q.x-p.x,q.z-p.z)>1) expect(bed.depth[i]).toBe(0)
      for (const offset of [1,stride,stride+1]) {
        const limit = step*Math.tan(t.looseAngle*Math.PI/180)*(offset>stride ? Math.SQRT2 : 1)
        expect(Math.abs(bed.heights[i]-bed.heights[i+offset])).toBeLessThanOrEqual(limit+t.slumpEpsilon)
      }
    })
    return bed
  }
  expect(run(true)).toEqual(run(false))
})

test('round stamps have a rim, full green pressure or two ordinary blows, leaving distant ground intact', () => {
  for (const green of [true,false]) {
    const r = start(42), p = points[1]
    player(r).clear(4)
    const before = r.bed.heights.slice()
    play(r,[pound(0,p,green ? (r.green+t.zoneWidth/2)*t.meterMs : 0)])
    patch(p,0.84,0.84,(i,q)=>{
      const d = Math.hypot(q.x-p.x,q.z-p.z)
      expect(r.bed.firmness[i]).toBe(d<=t.ramWidth/2 ? green ? 1 : 0.5 : 0)
      if (d>t.ramWidth/2+step) expect(r.bed.heights[i]).toBe(before[i])
    })
    if (!green) play(r,[pound(cycle,p)])
    expect(r.bed.rim.some(v=>v>0)).toBe(true)
    expect(r.bed.heights[sample(p)]).toBe(0)
  }
})

test('walking eases into the paved boost and back to normal only at a paving edge', () => {
  const road = start(42), p=points[0]
  expect(walkingSpeed(road,p,t.speed,500)).toBe(t.speed)
  road.paving.push({...p,id:500})
  const rising = walkingSpeed(road,p,t.speed,60)
  const fast = walkingSpeed(road,p,rising,200)
  expect(rising).toBeGreaterThan(t.speed)
  expect(rising).toBeLessThan(fast)
  expect(fast).toBeCloseTo(t.speed*4/3)
  expect(walkingSpeed(road,points[2],fast,200)).toBe(t.speed)
})

test('a bank that crumbles when loose can stand when compacted', () => {
  const bed = makeGround(0)
  const i = sample({ x:0,z:2 })
  bed.relief.fill(0)
  bed.heights.fill(0)
  bed.depth[i] = 0.2
  bed.heights[i] = -0.2
  bed.firmness.fill(1)
  bed.active.add(i)
  slump(bed,()=>false)
  expect(bed.depth[i]).toBe(0.2)
  bed.firmness.fill(0)
  bed.active.add(i)
  slump(bed,()=>false)
  expect(bed.depth[i]).toBeLessThan(0.2)
})

test('rotating the stance rotates the steep end, invalid stances do no work', () => {
  const road = start(42), point = points[1]
  player(road).clear(4)
  expect(apply(road,{ tool:'spade',point,from:{x:NaN,z:0},timeMs:0 })).toBe(false)
  const from = {x:-1,z:point.z}
  play(road,[{tool:'spade',point,from,timeMs:0}])
  const depth = (x:number) => road.bed.depth[sample({x,z:point.z})]
  expect(depth(0.3)).toBeGreaterThan(depth(-0.3))
  expect(depth(0.75)).toBe(0)
  expect(road.bed.active.size).toBeGreaterThan(0)
})

test('fixed soil updates and falling stone replay together over irregular frames', () => {
  function run(split: boolean) {
    const road = start(42)
    player(road).clear(4)
    const p = points[1]
    road.physics.toss(500,{x:0.6,z:p.z},{x:0.6,z:p.z,y:0.1})
    for(let n=0;n<3;n++) {
      play(road,[dig(n*t.strokeMs,{x:-n*0.13,z:p.z})])
      if(split) for(let j=0;j<5;j++) { advance(road,37); advance(road,23) }
      else advance(road,300)
    }
    return {bed:road.bed,loose:road.loose,soil:road.soil,seed:road.biteSeed}
  }
  expect(run(false)).toEqual(run(true))
})

const hammer = (id:number,timeMs:number):Order=>({tool:'hammer',id,timeMs})

test('mined rough stone keeps each cut through interruptions, requires four and stays dressed',()=>{
  const r=blank(), b=r.boulders[0], id=b.nextStone, p=points[1]
  prepareFloor(r)
  const point={x:b.x,y:1,z:b.z-t.boulderRadius}
  for(let n=0;n<t.chipsPerStone;n++) play(r,[{tool:'pick',first:b.first,point,timeMs:r.ready.pick}])
  expect(r.loose[0].z).toBeLessThan(point.z)
  expect(r.loose[0].x).toBeCloseTo(point.x)
  expect(r.physics.blows(id)).toBe(0)
  expect(apply(r,hammer(id,0))).toBe(false)
  play(r,[take(id)])
  expect(fit(r,p).reason).toBe('rough')
  expect(apply(r,pave(p))).toBe(false)
  for(let n=0;n<4;n++){
    expect(r.held).toBe(id)
    expect(apply(r,hammer(id,r.ready.hammer))).toBe(false)
    play(r,[drop(3,-1)])
    advance(r,2000)
    play(r,[hammer(id,n*450)])
    expect(apply(r,hammer(id,n*450+449))).toBe(false)
    expect(r.physics.blows(id)).toBe(n+1)
    if(n<3){
      expect(r.loose[0].height).toBe(t.stoneHeight)
      play(r,[take(id)])
      expect(apply(r,pave(p))).toBe(false)
    }
  }
  expect(apply(r,hammer(id,2000))).toBe(false)
  const slab=r.loose[0]
  expect(slab.height).toBe(t.dressedHeight)
  const covers=footprint(slab)
  for(const offset of [-0.01,0.01]){
    expect(covers({x:slab.x+t.stoneWidth/2+offset,z:slab.z})).toBe(offset<0)
    expect(covers({x:slab.x,z:slab.z+t.stoneLength/2+offset})).toBe(offset<0)
  }
  play(r,[take(id),pave(p),{tool:'hands',target:'paved',id},drop(3,-1)])
  expect(r.loose[0].height).toBe(t.dressedHeight)
  play(r,[take(id),pave(p)])
  expect(r.paving).toEqual([{...p,id}])
  expect(pavedAt(r,{x:p.x+t.paverWidth/2-0.01,z:p.z+t.paverLength/2-0.01})?.id).toBe(id)
})

test('dressing in a stack preserves the base, lowers the support and replays exactly',()=>{
  function stack(){
    const {road:r,lift}=stock()
    for(const id of [101,102]){
      play(r,[lift(id),drop(3,1,(id-101)*t.stoneHeight)])
      advance(r,2000)
    }
    for(let n=0;n<4;n++) play(r,[hammer(101,n*450)])
    const [a,b]=r.loose
    expect(a.height).toBeLessThan(t.stoneHeight)
    expect(a.y).toBeCloseTo(a.height/2,3)
    expect(r.physics.blows(b.id)).toBe(0)
    advance(r,2500)
    expect(b.y).toBeCloseTo(a.height+t.stoneHeight/2,2)
    for(let n=4;n<8;n++) play(r,[hammer(102,n*450)])
    advance(r,2500)
    expect(b.y).toBeCloseTo(1.5*t.dressedHeight,2)
    return r.loose
  }
  expect(stack()).toEqual(stack())
})

function holdPaver(r:Road,id:number){
  r.physics.putDown(id,{x:3,z:-1},0)
  advance(r,1500)
  for(let n=0;n<t.dressBlows;n++) play(r,[hammer(id,r.ready.hammer)])
  play(r,[take(id)])
}

function blank() {
  const r=start(42)
  r.plants.length=r.buried.length=0
  return r
}
function sideways(x:number,z:number,velocity=0):Order {
  return {tool:'spade',point:{x,z},from:{x:x-1,z},velocity:{x:velocity,z:0},timeMs:0}
}

test('the throw follows stance and movement, groups tightly and conserves volume',()=>{
  for (const sign of [-1,1]) {
    const hit=(speed:number)=>{
      const r=blank(),p={x:2.1*sign,z:6}
      play(r,[{tool:'spade',timeMs:0,from:{x:sign,z:6},point:p,velocity:{x:sign*speed,z:0}}])
      const removed=r.bed.depth.reduce((v,d,i)=>v+d*area(i),0)
      expect(soilTotal(r)).toBeCloseTo(removed,10)
      expect(r.soil.landed).toBe(0)
      const positions=r.soil.flights.map(a=>sign*a.x)
      advance(r,2500)
      expect(soilTotal(r)).toBeCloseTo(removed,10)
      expect(r.soil.landed).toBeCloseTo(removed,10)
      expect(r.soil.flights).toHaveLength(0)
      expect(apply(r,dig(2000,{x:sign*3.7,z:6}))).toBe(false)
      expect(apply(r,pound(2000,{x:sign*4.9,z:6}))).toBe(false)
      expect(positions.every(x=>x<=extent && x>t.width/2)).toBe(true)
      return positions
    }
    const rest=hit(0), moving=hit(t.speed)
    expect(moving.every((x,i)=>x>rest[i])).toBe(true)
    expect(hit(0)).toEqual(rest)
    expect(rest.every(x=>Math.abs(x-5.1)<0.03)).toBe(true)
    expect(moving.every((x,i)=>x-rest[i]<0.16)).toBe(true)
  }
})

function prepareFloor(r:Road,firm=true) {
  r.bed.depth.fill(t.firmDepth)
  r.bed.firmness.fill(firm?1:0)
  r.bed.heights.fill(-t.firmDepth)
  patch({x:-2,z:5},0.54,0.55,i=>{
    r.bed.depth[i]=0
    r.bed.heights[i]=0
    r.bed.firmness[i]=0
  })
}

test('a dug or rammed hollow fills with fresh loose earth and the spade uncovers the original bed',()=>{
  for(const firm of [false,true]){
    const r=blank(),p={x:0.84,z:5}
    prepareFloor(r,firm)
    play(r,[sideways(-2,5)])
    advance(r,2000)
    expect(cover(r,p)).toBeGreaterThan(0.05)
    expect(fit(r,p).reason).toBe('shallow')
    for(let i=1;i<=5 && cover(r,p)>0;i++) play(r,[dig(i*400,p)])
    expect(cover(r,p)).toBe(0)
    expect(r.bed.depth[sample(p)]).toBe(t.firmDepth)
    expect(r.bed.firmness[sample(p)]).toBe(Number(firm))
  }
})

test('a dirty slab still counts but cannot be lifted or speed walking until cleaned',()=>{
  const r=blank(),p={x:0.84,z:5}
  prepareFloor(r)
  holdPaver(r,900)
  play(r,[pave(p),sideways(-2,5)])
  advance(r,2000)
  const lift: Order={tool:'hands',target:'paved',id:900}
  expect(cover(r,p)).toBeGreaterThan(0)
  expect(pavedLength(r)).toBeCloseTo(0.6)
  expect(walkingSpeed(r,p,t.speed,500)).toBe(t.speed)
  expect(apply(r,lift)).toBe(false)
  patch(p,0.8,0.9,(_,q)=>{
    for(let k=0;k<6 && cover(r,q)>0;k++) play(r,[dig(r.ready.spade,q)])
  })
  expect(walkingSpeed(r,p,t.speed,500)).toBeGreaterThan(t.speed)
  play(r,[lift])
  expect(r.held).toBe(900)
})

test('70 percent ready and a maximum 8 cm error are independent limits',()=>{
  const r=blank(),p=points[1]
  prepareFloor(r)
  const ids:number[]=[]
  patch(p,t.paverWidth/2,t.paverLength/2,i=>ids.push(i))
  const n=Math.floor(ids.length*0.30)
  for(const i of ids.slice(0,n)) r.bed.firmness[i]=0
  expect(fit(r,p).reason).toBeUndefined()
  r.bed.firmness[ids[n]]=0
  expect(fit(r,p).reason).toBe('loose')
  r.bed.firmness.fill(1)
  r.soil.depth[soilIndex(p)]=0.081
  expect(fit(r,p).reason).toBe('shallow')
  r.soil.depth[soilIndex(p)]=0.08
  holdPaver(r,400)
  play(r,[pave(p)])
  expect(cover(r,p)).toBe(0)
})

test('a plant and an outcrop intercept a throw and take no dirt inside their footprints',()=>{
  for(const plant of [false,true]){
    const r=blank()
    const a={x:plant?1:2.5,z:5}
    if(plant) r.plants.push({...a,cuts:1,size:1})
    else Object.assign(r.boulders[0],a)
    play(r,[sideways(0,5)])
    expect(r.soil.flights.every(f=>f.x<a.x)).toBe(true)
    advance(r,2000)
    expect(cover(r,a)).toBe(0)
    expect(r.soil.landed).toBeGreaterThan(0)
  }
})

test('dirt buries a loose stone, and the cap and surrounding dirt can be dug',()=>{
  for(const x of [0.9,3.9]) {
    const r=blank(),p={x,z:5}
    r.physics.toss(500,p,{...p,y:0})
    advance(r,2000)
    // Multiple passes from slightly different directions cover the edges too.
    for (let n=0;n<10;n++) {
      const z=5+(n%3-1)*0.24
      const from=x-2.85+(n%2?0.24:-0.24)
      const o=sideways(from,z)
      if (o.tool==='spade') o.timeMs=r.ready.spade
      apply(r,o)
      advance(r,850)
    }
    // The broader deposits need more volume for complete burial.
    pile(r,p,18)
    expect(cover(r,p)).toBeGreaterThan(0)
    expect(apply(r,take(500))).toBe(false)
    const outside={x:x+0.39,z:5}
    const old=cover(r,outside)
    if(x>3) play(r,[dig(r.ready.spade,outside)])
    for(let i=0;i<10 && cover(r,p)>0;i++) play(r,[dig(r.ready.spade,p)])
    if(x>3) expect(cover(r,outside)).toBeLessThan(old)
    play(r,[take(500)])
  }
})

test('a moving stone cannot leave suspended dirt behind and replays over uneven frames',()=>{
  function run(split:boolean) {
    const r=blank()
    play(r,[sideways(-2,5)])
    advance(r,510)
    const p={x:0.85,z:5}
    r.physics.toss(500,p,{...p,y:0})
    if (split) for(let n=0;n<100;n++) {advance(r,17);advance(r,23)}
    else advance(r,4000)
    for(const [i,c] of r.soil.supports) {
      expect(c.id).toBe(500)
      expect(r.soil.base[i]).toBeLessThanOrEqual(r.loose[0].y+0.55)
    }
    return {soil:r.soil,loose:r.loose}
  }
  expect(run(false)).toEqual(run(true))
})

test('an isolated spot and a continuous film are ignored, squeezed out and conserved',()=>{
  for(const film of [true,false]){
    const r=blank(),p=points[1]
    prepareFloor(r)
    patch(p,film?0.8:step,film?0.9:step,(_,q)=>{
      const i=soilIndex(q)
      r.soil.depth[i]=film?0.04:0.077
      r.soil.base[i]=-t.firmDepth
    })
    expect(readiness(r,p).ready).toBe(readiness(r,p).total)
    expect(fit(r,p).blockers).toHaveLength(0)
    const volume=soilTotal(r)
    holdPaver(r,777)
    play(r,[pave(p)])
    advance(r,2000)
    expect(soilTotal(r)).toBeCloseTo(volume,10)
    expect(covered(r,p)).toBe(false)
  }
})

function pile(r:Road,p:{x:number,z:number},n:number){
  for(let i=0;i<n;i++){
    launch(r,{x:p.x-t.throwRange-1,z:p.z},{x:p.x-t.throwRange,z:p.z},0.1)
    advance(r,720)
  }
}
test('ten throws spread to a broad bank at rest, spill over the lip and conserve soil',()=>{
  const r=blank(),p={x:4,z:6}
  pile(r,p,10)
  expect(soilTotal(r)).toBeCloseTo(1,10)
  const surface=(i:number)=>r.soil.depth[i]?r.soil.depth[i]+r.soil.base[i]:ground(r,samples[i])
  let width=0, height=0, slope=0
  r.soil.depth.forEach((h,i)=>{
    if(!h) return
    height=Math.max(height,h)
    if(Math.floor(i/columns)===Math.floor(soilIndex(p)/columns)) width+=step
    for(const j of [1,-1,columns,-columns,columns+1,columns-1,1-columns,-1-columns]){
      slope=Math.max(slope,(surface(i)-surface(i+j))/(Math.hypot(j%columns===0?0:step,Math.abs(j)>1?step:0)))
    }
  })
  expect(height).toBeLessThan(width/3)
  expect(slope).toBeLessThanOrEqual(Math.tan(t.spoilAngle*Math.PI/180)+t.slumpEpsilon/step)
  prepareFloor(r)
  pile(r,{x:3.15,z:9},10)
  expect(cover(r,{x:2.25,z:9})).toBeGreaterThan(0)
  expect(soilTotal(r)).toBeCloseTo(2,9)
})

test('both ends and both sides admit landings, rethrows and no cuts into native ground',()=>{
  for(const [x,z,dx,dz] of [[0,0,0,-1],[0,t.length,0,1],[-2.4,6,-1,0],[2.4,6,1,0]]){
    const r=blank()
    const at=(d:number)=>({x:x+d*dx,z:z+d*dz})
    for(let n=0;n<2;n++){
      const d=n*t.throwRange
      play(r,[{tool:'spade',from:at(d-1),point:at(d),timeMs:r.ready.spade}])
      const volume=soilTotal(r)
      advance(r,1600)
      expect(cover(r,at(d+t.throwRange))).toBeGreaterThan(0)
      expect(soilTotal(r)).toBeCloseTo(volume,10)
      expect(apply(r,dig(r.ready.spade,at(d+1)))).toBe(false)
    }
    expect(soilTotal(r)).toBeCloseTo(r.bed.depth.reduce((v,h,i)=>v+h*area(i),0),9)
  }
})

test('feet follow bed, paving and landing soil, cross a low bank and climb out',()=>{
  const r=blank(),p={x:0,z:0.9}
  prepareFloor(r)
  expect(heightAt(r,p)).toBeCloseTo(-t.firmDepth)
  walkStep(r,p,0,-1.5)
  expect(heightAt(r,p)).toBe(0)
  walkStep(r,p,0,1.5)
  holdPaver(r,45)
  play(r,[pave(points[1])])
  expect(heightAt(r,p)).toBeCloseTo(0.04)
  const feet={x:4,z:6}
  pile(r,feet,3)
  expect(heightAt(r,feet)).toBeGreaterThan(0.15)
  walkStep(r,feet,0,-1.5)
  walkStep(r,feet,0,3)
  expect(feet.z).toBeCloseTo(7.5)
})

test('a tall bank stops a climb but surrounding deposits leave an escape',()=>{
  for(const ring of [false,true]){
    const r=blank(),p={x:0,z:5}
    samples.forEach(({x,z},i)=>{
      if((ring ? Math.hypot(x,z-5):x)>0.48) r.soil.depth[i]=1
    })
    walkStep(r,p,1.5,0)
    if(ring) expect(p.x).toBeCloseTo(1.5)
    else expect(p.x).toBeLessThan(0.5)
  }
})

test('tool change puts the held stone gently at the feet',()=>{
  const r=blank(),p={x:-3,z:4}
  r.held=777
  play(r,[{tool:'hands',target:'drop',point:p}])
  expect(r.held).toBeNull()
  expect(r.loose[0].y).toBeCloseTo(t.stoneHeight/2+0.025)
  advance(r,2000)
  expect(Math.hypot(r.loose[0].x-p.x,r.loose[0].z-p.z)).toBeLessThan(0.2)
})

test('a sustained steep rise blocks uphill travel, descending remains possible',()=>{
  const r=blank(),p={x:0,z:5}
  samples.forEach(({x},i)=>{r.soil.depth[i]=Math.max(0,x)})
  walkStep(r,p,1.2,0)
  expect(p.x).toBeLessThan(0.1)
  p.x=1.2
  walkStep(r,p,-1.2,0)
  expect(p.x).toBeCloseTo(0)
})

test('a cut through an existing bank wakes the toe and keeps the volume',()=>{
  const r=blank()
  pile(r,{x:3,z:6},5)
  const p={x:2.4,z:6}
  const before=cover(r,p)
  expect(before).toBeGreaterThan(0)
  const volume=soilTotal(r)
  play(r,[dig(0,p)])
  const toe={x:p.x+step,z:p.z}
  expect(cover(r,toe)).toBe(0)
  advance(r,1600)
  expect(cover(r,toe)).toBeGreaterThan(0)
  expect(soilTotal(r)).toBeCloseTo(volume,9)
})

const strike={x:0,z:6}, crumb={x:0.825,z:6}
function island(r:Road,x:number,wide:number,digging:boolean){
  patch({x,z:6},wide,step,(i)=>{
    if(digging) r.bed.depth[i]=t.firmDepth-0.125
    r.bed.firmness[i]=0
    r.bed.rim[i]=0.01
    update(r.bed,i)
  })
}

test('one stroke gathers a separate soil island and landed dirt into the same conserved throw',()=>{
  const r=blank(),puffs:Point[]=[]
  prepareFloor(r)
  island(r,0,step,true)
  island(r,crumb.x,step,true)
  const deposit={x:-0.75,z:6}
  const id=soilIndex(deposit)
  r.soil.base[id]=-t.firmDepth
  r.soil.depth[id]=0.025
  const expected=(18*0.125+0.025)*step**2
  expect(apply(r,dig(0,strike),puffs)).toBe(true)
  expect(puffs).toHaveLength(2)
  expect(cover(r,deposit)).toBe(0)
  expect(r.bed.depth[sample(crumb)]).toBe(t.firmDepth)
  expect(r.soil.flights.reduce((v,f)=>v+f.volume,0)).toBeCloseTo(expected,10)
  advance(r,1600)
  expect(soilTotal(r)).toBeCloseTo(expected,10)
})

for(const digging of [true,false]){
  const job=digging?'dig':'ram'
  test(job+' finishes a small enclosed patch beside the tool but leaves a wide or distant one',()=>{
    const r=blank()
    prepareFloor(r)
    island(r,0,step,digging)
    island(r,crumb.x,step,digging)
    island(r,-0.825,0.225,digging)
    island(r,1.35,step,digging)
    const puffs:Point[]=[]
    expect(apply(r,digging?dig(0,strike):pound(0,strike,(r.green+0.1)*t.meterMs),puffs)).toBe(true)
    const state=digging?r.bed.depth:r.bed.firmness
    expect(state[sample(crumb)]).toBe(digging?t.firmDepth:1)
    if(!digging) expect(r.bed.heights[sample(crumb)]).toBe(-t.firmDepth)
    expect(state[sample({x:-0.825,z:6})]).toBe(digging?t.firmDepth-0.125:0)
    expect(state[sample({x:1.35,z:6})]).toBe(digging?t.firmDepth-0.125:0)
    expect(puffs).toHaveLength(1)
  })
  test(job+' leaves patches connected out of the search, masked by roots or stones, or open to a verge',()=>{
    for(const kind of ['connected','plant','stone','buried','verge']){
      const r=blank()
      prepareFloor(r)
      const at=kind==='verge'?{x:1.575,z:6}:strike
      const q=kind==='verge'?{x:2.4,z:6}:crumb
      island(r,at.x,step,digging)
      island(r,q.x,step,digging)
      if(kind==='connected') island(r,1.425,0.45,digging)
      if(kind==='plant') r.plants.push({...q,size:0.68,cuts:1})
      if(kind==='stone') r.physics.toss(700,q,{...q,y:-t.firmDepth})
      if(kind==='buried') r.buried.push({...q,id:777,tilt:0,exposure:0,y:-0.22})
      play(r,[digging?dig(0,at):pound(0,at)])
      const i=sample(q)
      expect(digging?r.bed.depth[i]:r.bed.firmness[i],kind).toBe(digging?t.firmDepth-0.125:0)
    }
  })
}
