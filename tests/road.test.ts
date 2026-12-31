import { Charge } from '../src/rules/charge.ts'
import { expect, test } from 'vitest'
import { advance, apply, finished, scatter, readings, readyPlace, start } from '../src/rules/road.ts'
import type { Order, Road } from '../src/rules/road.ts'
import { dug, sample, stride } from '../src/rules/bed.ts'
import { tuning as t } from '../src/tuning.ts'
import { outsideRocks, rockScale } from '../src/rules/supply.ts'
import { tools } from '../src/content.ts'

const points = [0.9, 2.7].flatMap(z => [-1.6, 0, 1.6].map(x => ({ x, z })))
const cycle = t.ramBeatMs
const dig = (timeMs = 0, point = points[0], tile = 0): Order => ({ tool: 'spade', tile, point, timeMs })
const pound = (timeMs = 0, point = points[0], tile = 0, holdMs = 0): Order => ({ tool: 'rammer', tile, point, timeMs, holdMs })
const lift = (id: number, tile = 0): Order => ({ tool: 'hands', target: 'exposed', tile, id })
const take = (id: number): Order => ({ tool: 'hands', target: 'loose', id })
const drop = (x: number, z: number, y = 0): Order => ({ tool: 'hands', target: 'toss', from: { x, z }, point: { x, y, z } })
const slot = (index: number, tile = 0): Order => ({ tool: 'hands', target: 'slot', tile, index })

const mine = (first: number, timeMs: number): Order => ({ tool: 'pick', first, timeMs })

function route(road: Road, tile = 0, from = 0) {
  const { plants, stones } = road.tiles[tile]
  const cuts = plants.flatMap((plant, clump) =>
    Array<Order>(plant.cuts).fill({ tile, tool: 'billhook', clump }))
  const scoops = points.map((p, i) => dig(from + i * t.strokeMs, p, tile))
  const lifts = stones.flatMap(({ id }, i) => [lift(id, tile),
    drop(3 + (i % 2) * 0.9, tile * t.length + 0.6 + Math.floor(i / 2))])
  const areas = [0.9, 2.7].flatMap(z => [-1.2, 1.2].map(x => ({ x, z })))
  const presses = areas.flatMap(p => Array(t.blows).fill(p))
    .map((p, i) => pound(from + 6000 + i * cycle, p, tile))
  const b = road.boulders.find(b => tile >= b.first && tile < b.first + b.span)!
  const missing = t.slots - stones.length
  const picks = Array.from({ length: missing * t.chipsPerStone }, (_, i) => mine(b.first, road.ready.pick + i * t.pickMs))
  const ore = Array.from({ length: missing }, (_, i) => ({ id: b.nextStone + i }))
  const pave = [...stones, ...ore].flatMap(({ id }, i) => [take(id), slot(t.slots - 1 - i, tile)])
  const whole = [...cuts, ...scoops, ...lifts, ...presses, ...picks, ...pave]
  return { cuts, scoops, lifts, presses, picks, pave, whole }
}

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

test('forty independent grass tiles still allow the original work order', () => {
  expect(tools).toEqual(['billhook', 'spade', 'rammer', 'hands', 'pick'])
  const road = start(42)
  expect(road.tiles).toHaveLength(40)
  expect(road.tiles.every(tile => tile.ground === 'grass' && readings(tile).every(v => !v))).toBe(true)
  const { cuts, scoops, lifts, presses, picks: routePicks, pave, whole } = route(road)
  const tile = road.tiles[0]
  for (const order of [lifts[0], pave[0], { ...cuts[0], tile: -1 }])
    expect(apply(road, order)).toBe(false)
  play(road, cuts)
  expect(readings(tile)).toEqual([true, false, false, false])
  for (const order of [cuts[0], slot(1), lifts[0], pave[0]]) expect(apply(road, order)).toBe(false)
  play(road, [...scoops, ...lifts])
  expect(readings(tile)).toEqual([true, true, false, false])
  for (const order of [scoops[0], lifts[0], pave[1]]) expect(apply(road, order)).toBe(false)
  play(road, [take(0)])
  expect(apply(road, slot(0))).toBe(false)
  play(road, [drop(3, 0.6)])
  play(road, presses)
  expect(readings(tile)).toEqual([true, true, true, false])
  expect(apply(road, slot(0))).toBe(false)
  play(road, [...routePicks, ...pave])
  expect(readings(tile)).toEqual([true, true, true, true])
  for (const order of whole) expect(apply(road, order)).toBe(false)
  expect(finished(road)).toBe(1)
  expect(readings(road.tiles[1])).toEqual([false, false, false, false])
})

test('scattered plants vary in count and size, large plants survive one cut', () => {
  const road = start(42)
  const plants = road.tiles.flatMap(t => t.plants)
  expect(new Set(road.tiles.map(t => t.plants.length)).size).toBeGreaterThan(1)
  expect(new Set(plants.map(p => p.size)).size).toBe(3)
  expect(plants.reduce((n, p) => n + p.cuts, 0) / road.tiles.length).toBeCloseTo(5, 0)
  expect(road.tiles[0].plants).not.toEqual(start(43).tiles[0].plants)
  const clump = road.tiles[0].plants.findIndex(p => p.cuts > 1)
  const order: Order = { tile: 0, tool: 'billhook', clump }
  play(road, [order])
  expect(road.tiles[0].plants[clump].cuts).toBe(1)
  play(road, [order])
  expect(apply(road, order)).toBe(false)
})

test('held strokes land at new points only at the allowed rhythm, across tiles too', () => {
  const road = start(42)
  play(road, [...route(road).cuts, ...route(road, 1).cuts])
  const point = { x: 0.11, z: 1.72 }
  for (const ms of [-1, NaN, Infinity]) expect(apply(road, dig(ms))).toBe(false)
  expect(apply(road, dig(0, { x: 3, z: 1 }))).toBe(false)
  play(road, [dig(0, point)])
  const bed = road.tiles[0].bed
  const depth = -bed.heights[sample(point)]
  expect(depth).toBeGreaterThanOrEqual(t.depth)
  expect(bed.removed).toBeGreaterThan(0)
  const edge = -bed.heights[sample({ x: 1.4, z: point.z })]
  expect(edge).toBeLessThan(depth)
  expect(edge).toBeGreaterThan(0)
  expect(bed.heights[0]).toBe(0)
  const before = structuredClone(bed)
  for (const tile of [0, 1])
    expect(apply(road, dig(t.strokeMs - 1, points[0], tile))).toBe(false)
  expect(bed).toEqual(before)
  play(road, [dig(t.strokeMs), dig(5 * t.strokeMs, points[5])])
  expect(bed.heights[sample(points[0])]).toBeLessThanOrEqual(-t.depth)
  expect(bed.heights[sample(points[5])]).toBeLessThanOrEqual(-t.depth)
})

test('the excavated volume counts just the soil removed on each stroke', () => {
  const road = start(42)
  play(road, route(road).cuts)
  const bed = road.tiles[0].bed
  // Interior scoop, so every affected vertex represents a full sample area.
  const point = { x: -0.2, z: 1.8 }
  play(road, [dig(0, point)])
  const first = bed.removed
  play(road, [dig(t.strokeMs, point)])
  expect(bed.removed).toBeGreaterThan(first)
  const area = t.width * t.length / (t.across * t.along)
  expect(bed.removed).toBeCloseTo(-bed.heights.reduce((a, h) => a + h, 0) * area, 8)
})

test('scatter stops even when the gap exceeds the tile diagonal', () => {
  let draws = 0
  const random = () => { draws++; return 0.5 }
  expect(() => scatter(random, t.slots, t.stoneMargin, t.width + t.length)).toThrow(/attempt limit/)
  expect(draws).toBe(t.scatterAttempts * 2)
})

test('plants block direct digging and protect their roots from a nearby stroke', () => {
  const road = start(42)
  const tile = road.tiles[0], root = tile.plants[0]
  expect(apply(road, dig(0, root))).toBe(false)
  expect(tile.bed.removed).toBe(0)
  play(road, [dig(0, { x: root.x + 0.66, z: root.z })])
  expect(tile.bed.removed).toBeGreaterThan(0)
  expect(tile.bed.soil[sample(root)]).toBe(0)
  play(road, [dig(t.strokeMs, points[2], 1)])
  expect(road.tiles[1].bed.dug).toBeGreaterThan(0)
  expect(finished(road)).toBe(0)
})

test('an exposed stone blocks only its patch even if the bed is at depth', () => {
  const road = exposedRoad()
  const tile = road.tiles[0], stone = tile.stones[0]
  expect(dug(tile.bed)).toBe(true)
  expect(tile.stones.every(s => s.place === 'exposed')).toBe(true)
  expect(apply(road, pound(0, stone))).toBe(false)
  play(road, [pound(0, { x: stone.x + 0.64, z: stone.z })])
  expect(tile.bed.firmness[sample(stone)]).toBe(0)
  play(road, [lift(stone.id), pound(cycle, stone)])
  expect(road.held).toBe(stone.id)
})

test('ramming first cannot excavate or uncover a buried stone and digging erases firmness locally', () => {
  const road = start(42)
  const tile = road.tiles[0], s = tile.stones[0]
  play(road, [...route(road).cuts, ...route(road).presses])
  expect(readings(tile)).toEqual([true, false, true, false])
  expect(tile.bed.removed).toBe(0)
  expect(apply(road, lift(s.id))).toBe(false)
  play(road, [dig(11000, { x: -t.width / 2, z: t.length })])
  expect(tile.bed.firmness[sample({ x: -t.width / 2, z: t.length })]).toBe(0)
  play(road, [dig(12000, s), lift(s.id)])
  expect(tile.bed.firmness[sample(s)]).toBe(0)
  expect(tile.bed.firmness[sample(points[2])]).toBe(1)
  expect(readings(tile)[2]).toBe(false)
})

test('one place needs its own depth and firmness and takes one stone while other soil is untouched', () => {
  const road = start(42)
  const tile = road.tiles[0], p = points[2]
  const b = road.boulders[0]
  for (let i = 0; i < t.chipsPerStone; i++) play(road, [mine(0, i * t.pickMs)])
  play(road, [take(b.nextStone - 1), pound(0, p), pound(cycle, p)])
  expect(apply(road, slot(2))).toBe(false)
  play(road, [dig(2000, { ...p, z: 0.55 }), dig(2600, { ...p, z: 1.25 })])
  expect(apply(road, slot(2))).toBe(false)
  play(road, [pound(3200, p), pound(3800, p)])
  expect(readyPlace(road, 0, 2)).toBe(true)
  expect(apply(road, slot(1))).toBe(false)
  expect(road.held).toBe(b.nextStone - 1)
  play(road, [slot(2)])
  expect(tile.bed.heights[sample(points[3])]).toBe(0)
  expect(tile.slots.filter(x => x !== null)).toHaveLength(1)
  expect(readings(tile)).toEqual([false, false, false, false])
})

function exposedRoad(seed = 42) {
  const road = start(seed)
  const { cuts, scoops } = route(road)
  play(road, [...cuts, ...scoops])
  return road
}

test('release falls, settles on the shoulder and sleeps until picked up', () => {
  const road = exposedRoad()
  expect(apply(road, drop(3, 1))).toBe(false)
  play(road, [lift(0)])
  for (const bad of [lift(1), slot(1), drop(0, NaN), drop(50, 1)]) expect(apply(road, bad)).toBe(false)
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
    const road = exposedRoad()
    play(road, [lift(0), drop(x, z)])
    advance(road, 3000)
    const stone = road.loose[0]
    expect(stone.sleeping).toBe(true)
    expect(Math.hypot(stone.x - x, stone.z - z)).toBeLessThan(1)
  }
})

test('same seed and orders replay the exact pile, removal and fall across different frame batches', () => {
  function replay(batched: boolean) {
    const road = exposedRoad(3)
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
  const road = exposedRoad()
  play(road, [lift(0), drop(3.2, 1)])
  advance(road, 1500)
  play(road, [lift(1), drop(3.69, 1, t.stoneHeight)])
  advance(road, 3000)
  const upper = road.loose[1]
  expect(Math.abs(upper.rotation.z)).toBeGreaterThan(0.1)
  expect(upper.y).toBeLessThan(t.stoneHeight)
  expect(upper.sleeping).toBe(true)
})

test('a loose stone in a dug trench blocks ramming until picked up, including after digging under it', () => {
  const road = start(42)
  const a = route(road), b = route(road, 1, 12000)
  play(road, [...a.cuts, ...a.scoops, ...a.lifts, take(0), drop(0.5, 1.6, -0.35)])
  advance(road, 2500)
  expect(road.loose.find(s => s.id === 0)!.sleeping).toBe(true)
  expect(apply(road, pound(0, { x: 0.5, z: 1.6 }))).toBe(false)
  play(road, [pound(0, { x: 1.2, z: 1.6 })])
  expect(road.tiles[0].bed.firmness[sample({ x: 0.5, z: 1.6 })]).toBe(0)
  play(road, [take(0), drop(-1.5, 4.6)])
  expect(readings(road.tiles[0])).toEqual([true, true, false, false])
  advance(road, 2000)
  play(road, [...b.cuts, ...b.scoops, ...b.lifts])
  advance(road, 2500)
  expect(apply(road, pound(15000, { x: -1.5, z: 1 }, 1))).toBe(false)
  play(road, [take(0)])
  play(road, [pound(15000, { x: -1.5, z: 1 }, 1)])
})

test('local ramming accumulates blows, flattens the loose bed and leaves distant heights intact', () => {
  const road = start(42)
  const { cuts, scoops, lifts } = route(road)
  play(road, [...cuts, ...scoops, ...lifts])
  const bed = road.tiles[0].bed
  const near = sample(points[0]), far = sample(points[5])
  const distant = bed.heights[far]
  expect(bed.heights[near]).not.toBe(bed.heights[near + 1])
  const volume = bed.removed
  expect(apply(road, pound(0, { x: -3, z: 0 }))).toBe(false)
  play(road, [pound()])
  expect(bed.firmness[near]).toBe(0.5)
  expect(bed.firmness[far]).toBe(0)
  expect(bed.heights[far]).toBe(distant)
  const half = structuredClone(bed)
  expect(apply(road, pound(cycle - 1))).toBe(false)
  expect(bed).toEqual(half)
  play(road, [pound(cycle)])
  expect(bed.heights[near]).toBeCloseTo(-t.firmDepth)
  expect(bed.heights[near]).toBe(bed.heights[near + 1])
  expect(bed.removed).toEqual(volume)
  expect(bed.firmness[far]).toBe(0)
  expect(bed.heights[far]).toBe(distant)
  expect(readings(road.tiles[0])).toEqual([true, true, false, false])
})

test('extra blows only work if the brush reaches unfinished ground', () => {
  const road = start(42)
  const { cuts, scoops, lifts } = route(road)
  play(road, [...cuts, ...scoops, ...lifts])
  const hits = points.flatMap(point => [point, point]).map((point, i) => pound(i * cycle, point))
  play(road, hits.slice(0, -1))
  expect(readings(road.tiles[0])).toEqual([true, true, true, false])
  const done = structuredClone(road.tiles[0].bed)
  const other = road.tiles[1].bed.firmness.slice()
  play(road, [hits.at(-1)!])
  expect(road.tiles[0].bed).toEqual(done)
  expect(road.tiles[1].bed.firmness).not.toEqual(other)
  expect(apply(road, pound(20000, { x: 0, z: t.length / 2 }))).toBe(false)
})

test('any stone can pave another tile, with no reuse, even after resting on finished road', () => {
  const road = start(42)
  const a = route(road)
  play(road, [...a.cuts, ...a.scoops, ...a.lifts, ...a.presses, ...a.picks])
  const b = route(road, 1, 12000)
  play(road, [...b.cuts, ...b.scoops, ...b.lifts, ...b.presses, ...b.picks])
  expect(apply(road, slot(1))).toBe(false)
  play(road, [take(0), slot(5, 1)])
  expect(road.tiles[1].slots[5]).toBe(0)
  expect(apply(road, take(0))).toBe(false)
  play(road, [take(6)])
  expect(apply(road, slot(5, 1))).toBe(false)
  expect(road.held).toBe(6)
  play(road, [slot(5), ...a.pave.slice(2), take(7)])
  expect(readings(road.tiles[0])).toEqual([true, true, true, true])
  play(road, [drop(0, 1.5)])
  advance(road, 2000)
  expect(readings(road.tiles[0])).toEqual([true, true, true, true])
  play(road, [take(7)])
  play(road, [slot(4, 1), ...b.pave.slice(4)])
  expect(finished(road)).toBe(2)
  expect(road.held).toBeNull()
})

test('identical seed and orders reproduce plants, stones, heights and partial compaction', () => {
  const a = start(42), b = start(42)
  const { cuts, scoops, lifts } = route(a, 0, 12000)
  const orders = [...route(a, 2).whole, ...cuts, ...scoops, ...lifts, pound(20000)]
  play(a, orders)
  play(b, orders)
  expect(a).toEqual(b)
})

test('all 240 loose stones and the surplus can sleep and stay still while time passes', { timeout: 30000 }, () => {
  const road = start(42)
  for (let tile = 0; tile < t.tiles; tile++) {
    const { cuts, scoops, lifts } = route(road, tile, tile * 12000)
    play(road, [...cuts, ...scoops, ...lifts])
    advance(road, 2000)
  }
  for (const b of [...road.boulders]) {
    while (b.remaining) {
      play(road, [mine(b.first, road.ready.pick)])
      advance(road, t.pickMs)
    }
    advance(road, 4000)
  }
  expect(road.loose.length).toBeGreaterThanOrEqual(240)
  expect(road.loose.every(s => s.sleeping)).toBe(true)
  const rest = structuredClone(road.loose)
  for (let i = 0; i < 10000; i++) advance(road, 16)
  expect(road.loose).toEqual(rest)
  play(road, [take(0), drop(3, 0.6)])
  advance(road, 100)
  expect(road.loose.filter(s => !s.sleeping).map(s => s.id)).toEqual([0])
})

test('all stones pave exactly one slot across six seeds in reverse tile order', () => {
  for (const seed of [0, 1, 13, 42, 123456789, 0xffffffff]) {
    const road = start(seed)
    for (let tile = t.tiles - 1; tile >= 0; tile--) {
      expect(road.tiles[tile].stones.length).toBeLessThan(t.slots)
      play(road, route(road, tile, (t.tiles - tile) * 12000).whole)
      expect(new Set(road.tiles[tile].slots).size).toBe(t.slots)
    }
    expect(finished(road)).toBe(40)
    expect(road.loose).toEqual([])
    expect(road.held).toBeNull()
    expect(new Set(road.tiles.flatMap(tile => tile.slots)).size).toBe(t.tiles * t.slots)
    expect(road.boulders.reduce((n, b) => n + b.remaining, 0)).toBeGreaterThan(0)
  }
})

test('level toss follows sight in a low arc, lands near 1.5 m and replays exactly', () => {
  function run() {
    const road = exposedRoad()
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
  const road = exposedRoad()
  for (let id = 0; id < 2; id++) {
    play(road, [lift(id), { tool: 'hands', target: 'toss', from: { x: 3, z: 0.9 },
      point: { x: 3, y: id * t.stoneHeight, z: 1 } }])
    advance(road, 2000)
    const stone = road.loose[id]
    expect(Math.hypot(stone.x - 3, stone.z - 0.9)).toBeLessThan(0.15)
    expect(stone.y).toBeCloseTo((id + 0.5) * t.stoneHeight, 2)
  }
})

test('a heap cannot hide a stone, including when it grows underneath one', () => {
  const road = exposedRoad()
  const z = t.length / 2
  play(road, [lift(0), drop(t.heapX, z), lift(1), drop(t.heapX, z + t.length)])
  advance(road, 3000)
  const b = route(road, 1, 12000)
  play(road, [...b.cuts, ...b.scoops])
  advance(road, 4000)
  for (const stone of road.loose) {
    expect(stone.sleeping).toBe(true)
    const radius = Math.hypot(stone.x - t.heapX, stone.z - (stone.id * t.length + z))
    expect(radius > t.heapWidth / 2 || stone.y > t.heapHeight * 0.8).toBe(true)
  }
})

test('seeded green moves on each blow, a tap, miss and full bar all do ordinary work', () => {
  function blows(seed: number, green: boolean) {
    const road = start(seed)
    const { cuts, scoops, lifts } = route(road)
    play(road, [...cuts, ...scoops, ...lifts])
    const bed = road.tiles[0].bed
    const zones = [road.green]
    const work = []
    const holds = [0, 50, t.meterMs, t.meterMs + 250]
    for (const [i, point] of [points[0], points[2], points[3], points[5]].entries()) {
      expect(road.green).toBeGreaterThan(0.05)
      expect(road.green + t.zoneWidth).toBeLessThan(1)
      const good = (road.green + t.zoneWidth / 2) * t.meterMs
      play(road, [pound(i * cycle, point, 0, green ? good : holds[i])])
      work.push(bed.firmness[sample(point)])
      expect(road.green).not.toBe(zones.at(-1))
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

test('finishing the dig and ram thresholds leaves no shallow or loose patches', () => {
  const road = start(42)
  const { cuts, scoops, lifts, presses } = route(road)
  const bed = road.tiles[0].bed
  play(road, [...cuts, ...scoops, ...lifts])
  expect(bed.heights.every(y => y <= -t.depth)).toBe(true)
  play(road, presses)
  expect(bed.firmness.every(v => v === 1)).toBe(true)
  expect(bed.heights.every(y => y === Math.fround(-t.firmDepth))).toBe(true)
})

test('a horizontal throw into the heap settles visibly outside the dirt', () => {
  const road = exposedRoad()
  play(road, [lift(0), { tool: 'hands', target: 'toss', from: { x: -2.95, z: 1.8 },
    point: { x: -8, y: t.eye, z: 1.8 } }])
  advance(road, 4000)
  const s = road.loose[0]
  expect(s.sleeping).toBe(true)
  expect(Math.hypot(s.x - t.heapX, s.z - 1.8) > t.heapWidth / 2 || s.y > t.heapHeight * 0.8).toBe(true)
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
test('every road has 10–15 percent extra stone, 1–4 per trench and clear shoulders', () => {
  for (const seed of seeds) {
    const road = start(seed)
    const n = road.tiles.reduce((n, tile) => n + tile.stones.length, 0)
    const total = n + road.boulders.reduce((n, b) => n + b.capacity, 0)
    expect(road.boulders).toHaveLength(5)
    expect(total).toBeGreaterThanOrEqual(264)
    expect(total).toBeLessThanOrEqual(276)
    expect(road.tiles.every(tile => tile.stones.length >= 1 && tile.stones.length <= 4)).toBe(true)
    for (const [i, b] of road.boulders.entries()) {
      expect(Math.abs(b.x) - t.boulderRadius).toBeGreaterThan(t.width / 2)
      const heapZ = (Math.floor(b.z / t.length) + 0.5) * t.length
      expect(Math.hypot(b.x - t.heapX, b.z - heapZ)).toBeGreaterThan(t.heapWidth / 2 + t.boulderRadius)
      if (i) expect(b.z - road.boulders[i - 1].z).toBeGreaterThan(2 * t.boulderRadius)
    }
  }
})

test('each prefix can be paved looking no more than four tiles ahead', () => {
  for (const seed of seeds) {
    const { tiles, boulders } = start(seed)
    for (let count = 1; count <= t.tiles; count++) {
      const end = Math.min(t.tiles, count + 4)
      const buried = tiles.slice(0, end).reduce((n, tile) => n + tile.stones.length, 0)
      const mined = boulders.filter(b => b.z < end * t.length).reduce((n, b) => n + b.capacity, 0)
      expect(buried + mined).toBeGreaterThanOrEqual(t.slots * count)
    }
  }
})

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
  const road = exposedRoad()
  const b = road.boulders[0]
  play(road, [lift(0), drop(b.x, b.z)])
  advance(road, 2000)
  expect(road.loose[0].y).toBeCloseTo(t.boulderHeight + t.stoneHeight / 2, 2)
  while (b.remaining) {
    play(road, [mine(b.first, road.ready.pick)])
    advance(road, t.pickMs)
    if (!b.hits) play(road, [take(b.nextStone - 1), drop(-3.1, 50 + b.remaining)])
  }
  advance(road, 2000)
  expect(road.loose[0].y).toBeCloseTo(t.stoneHeight / 2, 2)
})

test('seeded dig yields are balanced across 4000 tiles', () => {
  const totals = [0, 0, 0, 0]
  for (let seed = 0; seed < 100; seed++)
    for (const tile of start(seed).tiles) totals[tile.stones.length - 1]++
  for (const n of totals) {
    expect(n).toBeGreaterThan(880)
    expect(n).toBeLessThan(1120)
  }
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
  const p = { x: t.heapX, z: t.length / 2 }
  outsideRocks(p, road.boulders)
  expect(p).toEqual({ x: t.heapX, z: t.length / 2 })
})

test('a stone at the face cannot stop mining and a depleted outcrop cannot stop walking', () => {
  const road = exposedRoad(), b = road.boulders[0]
  play(road, [lift(0), drop(b.x - t.boulderRadius - 0.42, b.z)])
  advance(road, 1500)
  while (b.remaining) play(road, [mine(b.first, road.ready.pick)])
  expect(road.loose).toHaveLength(b.capacity + 1)
  const p = { x: b.x, z: b.z }
  outsideRocks(p, road.boulders)
  expect(p.x).toBe(b.x)
})

test('threshold cleanup waits for a plant or a stone and resumes when cleared', () => {
  const road = start(42)
  const tile = road.tiles[0]
  const { cuts, scoops, presses } = route(road)
  const plant = tile.plants[2]
  play(road, [...cuts.filter(c => c.tool === 'billhook' && c.clump !== 2), ...scoops])
  expect(tile.bed.soil[sample(plant)]).toBe(0)
  expect(dug(tile.bed)).toBe(false)
  play(road, [{ tile: 0, tool: 'billhook', clump: 2 }])
  expect(dug(tile.bed)).toBe(true)
  const s = tile.stones[2]
  play(road, [lift(0), drop(3, 1), lift(1), drop(3, 2), ...presses])
  expect(tile.bed.firmness[sample(s)]).toBe(0)
  expect(readings(tile)[2]).toBe(false)
  play(road, [lift(s.id)])
  expect(readings(tile)[2]).toBe(true)
})

test('a rolling obstruction releases the last soil on the same tick across frame batches', () => {
  function run(frame: number) {
    const road = exposedRoad()
    const { lifts, presses } = route(road)
    play(road, [...lifts, take(0), { tool: 'hands', target: 'toss',
      from: { x: 0, z: 0 }, point: { x: 0, z: 5, y: t.eye } }, ...presses])
    expect(readings(road.tiles[0])[2]).toBe(false)
    for (let i = 0; i < 2000; i += frame) advance(road, frame)
    return { bed: road.tiles[0].bed, loose: road.loose }
  }
  expect(run(20)).toEqual(run(2000))
})

for (const kind of ['spade', 'ordinary', 'green']) {
  test(kind + ' crosses a shared line exactly like the middle, from either tile', () => {
    function run(id: number, z: number) {
      const road = start(42)
      play(road, [...route(road).cuts, ...route(road, 1).cuts])
      const p = { x: 0, z }
      const hold = kind === 'green' ? (road.green + t.zoneWidth / 2) * t.meterMs : 0
      play(road, [kind === 'spade' ? dig(0, p, id) : pound(0, p, id, hold)])
      return road
    }
    const mid = run(0, t.length / 2)
    const line = run(0, t.length)
    const other = run(1, 0)
    const [a, b] = line.tiles.map(tile => tile.bed)
    const half = t.along / 2 * stride
    for (const field of ['soil', 'heights', 'firmness'] as const) {
      const joined = [...a[field].slice(half), ...b[field].slice(stride, half + stride)]
      expect(joined).toEqual([...mid.tiles[0].bed[field]])
      expect(a[field].slice(-stride)).toEqual(b[field].slice(0, stride))
    }
    expect(a.removed + b.removed).toBeCloseTo(mid.tiles[0].bed.removed, 10)
    expect(line.tiles.slice(0, 2)).toEqual(other.tiles.slice(0, 2))
    expect(line.ready).toEqual(mid.ready)
    expect(line.green).toBe(mid.green)
  })
}

test('a near-line scoop respects roots across the line and uncovers a stone there', () => {
  const road = start(42)
  const far = road.tiles[1]
  const root = far.plants[0]
  const s = far.stones[2]
  const p = { x: root.x, z: t.length - 0.03 }
  play(road, [dig(0, p)])
  expect(far.bed.soil[sample(root)]).toBe(0)
  expect(far.bed.soil[sample({ x: root.x + 0.57, z: root.z })]).toBeLessThan(0)
  expect(s.place).toBe('exposed')
  play(road, [pound(0, p)])
  expect(far.bed.firmness[sample(s)]).toBe(0)
  expect(far.bed.firmness[sample({ x: 0.42, z: 0.76 })]).toBeGreaterThan(0)
  expect(far.bed.firmness[sample(root)]).toBe(0)
})

test('the strip clips at both ends and both shoulders without losing the inside half', () => {
  for (const [id, z] of [[0, 0], [t.tiles - 1, t.length]]) {
    for (const x of [-t.width / 2, t.width / 2]) {
      const road = start(42)
      const edge = { x, z }
      play(road, [...route(road, id).cuts, dig(0, edge, id), pound(0, edge, id)])
      const bed = road.tiles[id].bed
      expect(bed.soil[sample(edge)]).toBeLessThanOrEqual(-t.depth)
      expect(bed.firmness[sample(edge)]).toBe(0.5)
      expect(road.tiles.filter(tile => tile.bed.removed)).toHaveLength(1)
      for (const p of [{ x: x * 1.01, z }, { x, z: z ? z + 0.01 : -0.01 }]) {
        expect(apply(road, dig(2000, p, id))).toBe(false)
        expect(apply(road, pound(2000, p, id))).toBe(false)
      }
    }
  }
})

test('cleanup, volumes and a loose stone spanning the seam replay with both supports updated', () => {
  function run(frame: number) {
    const road = start(42)
    const { cuts, scoops, lifts, presses } = route(road)
    play(road, [...cuts, ...route(road, 1).cuts, ...scoops, ...lifts, ...presses])
    const [left, right] = road.tiles
    expect(dug(left.bed)).toBe(true)
    expect(dug(right.bed)).toBe(false)
    expect(right.bed.soil.slice(0, stride)).toEqual(left.bed.soil.slice(-stride))
    expect(right.bed.firmness.slice(0, stride)).toEqual(left.bed.firmness.slice(-stride))
    expect(right.bed.dug).toBe(right.bed.soil.filter(h => h <= -t.depth).length)
    expect(right.bed.firm).toBe(right.bed.firmness.filter(f => f === 1).length)
    play(road, [take(0), drop(0, t.length, -0.32)])
    for (let ms = 0; ms < 3000; ms += frame) advance(road, frame)
    expect(road.loose.find(s => s.id === 0)!.sleeping).toBe(true)
    return { beds: [left.bed, right.bed], loose: road.loose }
  }
  expect(run(20)).toEqual(run(100))
})
