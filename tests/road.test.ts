import { expect, test } from 'vitest'
import { apply, finished, meterAt, next, start } from '../src/rules/road.ts'
import type { Order, Road } from '../src/rules/road.ts'
import { dug, sample } from '../src/rules/bed.ts'
import { tuning as t } from '../src/tuning.ts'
import { tools } from '../src/content.ts'

const points = [0.9, 2.7].flatMap(z => [-1.6, 0, 1.6].map(x => ({ x, z })))
const dig = (meter: number, point = points[0]): Order => ({ tile: 0, tool: 'spade', point, meter })
const pound = (heldMs: number, point = points[0]): Order => ({ tile: 0, tool: 'rammer', point, heldMs })
const hands = (target: 'exposed' | 'pile' | 'slot', index: number): Order =>
  ({ tile: 0, tool: 'hands', target, index })

function route(road: Road, tile = 0) {
  const { plants, stones } = road.tiles[tile]
  const here = (order: Order): Order => ({ ...order, tile })
  const cuts = plants.flatMap((plant, clump) =>
    Array<Order>(plant.cuts).fill({ tile, tool: 'billhook', clump }))
  const scoops = points.map(p => here(dig(0.8, p)))
  const lifts = stones.map((_, i) => here(hands('exposed', i)))
  const presses = points.map(p => here(pound(t.ramMs, p)))
  const pave = stones.flatMap((_, i) => [here(hands('pile', i)), here(hands('slot', t.slots - 1 - i))])
  const whole = [...cuts, ...scoops, ...lifts, ...presses, ...pave]
  return { cuts, scoops, lifts, presses, pave, whole }
}

function play(road: Road, orders: Order[]) {
  for (const order of orders) expect(apply(road, order)).toBe(true)
}

test('forty independent grass tiles, tools and jobs in the new order', () => {
  expect(tools).toEqual(['billhook', 'spade', 'rammer', 'hands'])
  const road = start(42)
  expect(road.tiles).toHaveLength(40)
  expect(road.tiles.every(tile => tile.ground === 'grass' && next(tile) === 'clear')).toBe(true)
  const { cuts, scoops, lifts, presses, pave, whole } = route(road)
  const tile = road.tiles[0]
  for (const order of [scoops[0], presses[0], lifts[0], pave[0], { ...cuts[0], tile: -1 }])
    expect(apply(road, order)).toBe(false)
  play(road, cuts)
  expect(next(tile)).toBe('dig')
  for (const order of [cuts[0], presses[0], lifts[0], pave[0]]) expect(apply(road, order)).toBe(false)
  play(road, [...scoops, ...lifts])
  expect(next(tile)).toBe('ram')
  for (const order of [scoops[0], lifts[0], pave[0]]) expect(apply(road, order)).toBe(false)
  play(road, presses)
  expect(next(tile)).toBe('lay')
  expect(apply(road, presses[0])).toBe(false)
  play(road, pave)
  expect(next(tile)).toBe('done')
  for (const order of whole) expect(apply(road, order)).toBe(false)
  expect(finished(road)).toBe(1)
  expect(next(road.tiles[1])).toBe('clear')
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

test('tap cutoff, early and late small bites, inclusive zone and soft local edges', () => {
  const road = start(42)
  play(road, route(road).cuts)
  const before = structuredClone(road.tiles[0])
  for (const meter of [0, t.minimum - 0.001, NaN, 2]) expect(apply(road, dig(meter))).toBe(false)
  expect(road.tiles[0]).toEqual(before)
  const point = { x: 0.11, z: 1.72 }
  for (const meter of [t.minimum, 0.69, 0.7, 0.9, meterAt(2 * t.fillMs)]) {
    const copy = structuredClone(road)
    play(copy, [dig(meter, point)])
    const { heights } = copy.tiles[0].bed
    const depth = -heights[sample(point)]
    if (meter >= 0.7 && meter <= 0.9) expect(depth).toBeGreaterThanOrEqual(t.depth)
    else expect(depth).toBeCloseTo(t.smallBite * (t.depth + t.looseRelief))
    const edge = -heights[sample({ x: 1.4, z: point.z })]
    expect(edge).toBeLessThan(depth)
    expect(edge).toBeGreaterThan(0)
    expect(heights[0]).toBe(0)
  }
  expect(apply(road, dig(0.8, { x: 3, z: 1 }))).toBe(false)
})

test('coverage alone cannot finish a trench with buried or unlifted stones', () => {
  const road = start(42)
  const { cuts, scoops, lifts } = route(road)
  const tile = road.tiles[0]
  play(road, [...cuts, ...scoops])
  expect(dug(tile.bed)).toBe(true)
  expect(tile.stones.every(s => s.place === 'exposed')).toBe(true)
  play(road, lifts.slice(1))
  expect(apply(road, lifts[1])).toBe(false)
  expect(next(tile)).toBe('dig')
  expect(apply(road, pound(t.ramMs))).toBe(false)
  play(road, [lifts[0]])
  expect(next(tile)).toBe('ram')
})

test('a buried stone in a small untouched corner still blocks ramming', () => {
  const road = start(1)
  const tile = 11
  const { cuts, scoops } = route(road, tile)
  // A last scoop offset toward the center leaves the far right corner high.
  play(road, [...cuts, ...scoops.slice(0, -1), { ...dig(0.8, { x: 0.84, z: 2.44 }), tile }])
  const trench = road.tiles[tile]
  expect(dug(trench.bed)).toBe(true)
  for (const [index, stone] of trench.stones.entries())
    if (stone.place === 'exposed') play(road, [{ ...hands('exposed', index), tile }])
  const index = trench.stones.findIndex(s => s.place === 'buried')
  expect(index).toBeGreaterThanOrEqual(0)
  expect(next(trench)).toBe('dig')
  const lift = { ...hands('exposed', index), tile }
  expect(apply(road, lift)).toBe(false)
  expect(apply(road, { ...pound(t.ramMs), tile })).toBe(false)
  play(road, [{ ...dig(0.8, trench.stones[index]), tile }, lift])
  expect(next(trench)).toBe('ram')
})

test('lifting during digging puts just the revealed stone on its local pile', () => {
  const road = start(42)
  const tile = road.tiles[0]
  play(road, route(road).cuts)
  play(road, [dig(0.8, tile.stones[0]), hands('exposed', 0)])
  expect(tile.stones[0].place).toBe('pile')
  expect(tile.stones.some(s => s.place === 'buried')).toBe(true)
  expect(apply(road, hands('pile', 0))).toBe(false)
  expect(next(tile)).toBe('dig')
})

test('local ramming accumulates hold, flattens the loose bed and leaves distant heights intact', () => {
  const road = start(42)
  const { cuts, scoops, lifts } = route(road)
  play(road, [...cuts, ...scoops, ...lifts])
  const bed = road.tiles[0].bed
  const near = sample(points[0]), far = sample(points[5])
  const distant = bed.heights[far]
  expect(bed.heights[near]).not.toBe(bed.heights[near + 1])
  expect(apply(road, pound(-1))).toBe(false)
  play(road, [pound(t.ramMs / 2)])
  expect(bed.firmness[near]).toBe(0.5)
  play(road, [pound(t.ramMs / 2)])
  expect(bed.heights[near]).toBeCloseTo(-t.firmDepth)
  expect(bed.heights[near]).toBe(bed.heights[near + 1])
  expect(bed.firmness[far]).toBe(0)
  expect(bed.heights[far]).toBe(distant)
  expect(next(road.tiles[0])).toBe('ram')
})

test('only the selected local stone goes to an empty slot, no duplicate or cross-tile use', () => {
  const road = start(42)
  for (const tile of [0, 1]) {
    const { cuts, scoops, lifts, presses } = route(road, tile)
    play(road, [...cuts, ...scoops, ...lifts, ...presses])
  }
  expect(apply(road, hands('slot', 1))).toBe(false)
  play(road, [hands('pile', 0)])
  expect(apply(road, hands('pile', 1))).toBe(false)
  expect(apply(road, { ...hands('slot', 1), tile: 1 })).toBe(false)
  play(road, [hands('slot', 1)])
  expect(road.tiles[0].stones[0].place).toBe(1)
  expect(apply(road, hands('pile', 0))).toBe(false)
  play(road, [hands('pile', 1)])
  expect(apply(road, hands('slot', 1))).toBe(false)
  expect(road.held).toEqual({ tile: 0, index: 1 })
  play(road, [hands('slot', 0)])
  expect(road.held).toBeNull()
})

test('identical seed and orders reproduce plants, stones, heights and partial compaction', () => {
  const a = start(42), b = start(42)
  const { cuts, scoops, lifts } = route(a)
  const orders = [...route(a, 2).whole, ...cuts, ...scoops, ...lifts, pound(213)]
  play(a, orders)
  play(b, orders)
  expect(a).toEqual(b)
})

test('each tile yields its six stones and can finish independently across seeds', () => {
  for (const seed of [0, 1, 13, 42, 123456789, 0xffffffff]) {
    const road = start(seed)
    for (let tile = t.tiles - 1; tile >= 0; tile--) {
      expect(road.tiles[tile].stones).toHaveLength(t.slots)
      play(road, route(road, tile).whole)
      expect(new Set(road.tiles[tile].stones.map(s => s.place)).size).toBe(t.slots)
    }
    expect(finished(road)).toBe(40)
  }
})
