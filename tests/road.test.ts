import { expect, test } from 'vitest'
import { apply, finished, scatter, next, start } from '../src/rules/road.ts'
import type { Order, Road } from '../src/rules/road.ts'
import { dug, sample } from '../src/rules/bed.ts'
import { tuning as t } from '../src/tuning.ts'
import { tools } from '../src/content.ts'

const points = [0.9, 2.7].flatMap(z => [-1.6, 0, 1.6].map(x => ({ x, z })))
const dig = (elapsedMs: number, point = points[0]): Order => ({ tile: 0, tool: 'spade', point, elapsedMs })
const pound = (point = points[0]): Order => ({ tile: 0, tool: 'rammer', point })
const hands = (target: 'exposed' | 'drop' | 'pile' | 'slot', index: number): Order =>
  ({ tile: 0, tool: 'hands', target, index })

function route(road: Road, tile = 0) {
  const { plants, stones } = road.tiles[tile]
  const here = (order: Order): Order => ({ ...order, tile })
  const cuts = plants.flatMap((plant, clump) =>
    Array<Order>(plant.cuts).fill({ tile, tool: 'billhook', clump }))
  const scoops = points.map(p => here(dig(t.driveMs, p)))
  const lifts = stones.flatMap((_, i) => [here(hands('exposed', i)), here(hands('drop', i))])
  const areas = [0.9, 2.7].flatMap(z => [-1.2, 1.2].map(x => ({ x, z })))
  const presses = areas.flatMap(p => Array<Order>(t.blows).fill(here(pound(p))))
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

test('drive timing, inclusive seat start, timeout and soft local edges', () => {
  const road = start(42)
  play(road, route(road).cuts)
  const before = structuredClone(road.tiles[0])
  const timeout = t.driveMs + t.seatedMs
  for (const ms of [-1, NaN, timeout, timeout + 1, Infinity]) expect(apply(road, dig(ms))).toBe(false)
  expect(road.tiles[0]).toEqual(before)
  const point = { x: 0.11, z: 1.72 }
  for (const ms of [0, t.driveMs - 1, t.driveMs, timeout - 1]) {
    const copy = structuredClone(road)
    play(copy, [dig(ms, point)])
    const { heights, removed } = copy.tiles[0].bed
    const depth = -heights[sample(point)]
    if (ms >= t.driveMs) expect(depth).toBeGreaterThanOrEqual(t.depth)
    else expect(depth).toBeCloseTo(t.smallBite * (t.depth + t.looseRelief))
    expect(removed.left).toBe(0)
    expect(removed.right).toBeGreaterThan(0)
    const edge = -heights[sample({ x: 1.4, z: point.z })]
    expect(edge).toBeLessThan(depth)
    expect(edge).toBeGreaterThan(0)
    expect(heights[0]).toBe(0)
  }
  expect(apply(road, dig(t.driveMs, { x: 3, z: 1 }))).toBe(false)
})

test('the excavated volume counts just the soil removed on each heave', () => {
  const road = start(42)
  play(road, route(road).cuts)
  const bed = road.tiles[0].bed
  // Interior scoop, so every affected vertex represents a full sample area.
  const point = { x: -0.2, z: 1.8 }
  play(road, [dig(0, point)])
  const first = bed.removed.left
  play(road, [dig(t.driveMs, point)])
  expect(bed.removed.left).toBeGreaterThan(first)
  expect(bed.removed.right).toBe(0)
  const area = t.width * t.length / (t.across * t.along)
  expect(bed.removed.left).toBeCloseTo(-bed.heights.reduce((a, h) => a + h, 0) * area, 8)
})

test('rapid double clicks lose over the whole trench even without any aiming time', () => {
  function finish(ms: number) {
    const road = start(42)
    const tile = road.tiles[0]
    play(road, route(road).cuts)
    let n = 0
    while (!dug(tile.bed) || tile.stones.some(s => s.place === 'buried')) {
      if (n >= 100) throw Error('Trench never dug')
      apply(road, dig(ms, points[n++ % points.length]))
    }
    return n * (ms + t.heaveMs)
  }
  expect(finish(0)).toBeGreaterThan(2 * finish(t.driveMs))
})

test('scatter stops even when the gap exceeds the tile diagonal', () => {
  let draws = 0
  const random = () => { draws++; return 0.5 }
  expect(() => scatter(random, t.slots, t.stoneMargin, t.width + t.length)).toThrow(/attempt limit/)
  expect(draws).toBe(t.scatterAttempts * 2)
})

test('coverage alone cannot finish a trench with buried or unlifted stones', () => {
  const road = start(42)
  const { cuts, scoops, lifts } = route(road)
  const tile = road.tiles[0]
  play(road, [...cuts, ...scoops])
  expect(dug(tile.bed)).toBe(true)
  expect(tile.stones.every(s => s.place === 'exposed')).toBe(true)
  play(road, lifts.slice(2))
  expect(apply(road, lifts[1])).toBe(false)
  expect(next(tile)).toBe('dig')
  expect(apply(road, pound())).toBe(false)
  play(road, [lifts[0]])
  expect(next(tile)).toBe('dig')
  expect(apply(road, pound())).toBe(false)
  play(road, [lifts[1]])
  expect(next(tile)).toBe('ram')
})

test('a buried stone in a small untouched corner still blocks ramming', () => {
  const road = start(1)
  const tile = 11
  const { cuts, scoops } = route(road, tile)
  // A last scoop offset toward the center leaves the far right corner high.
  play(road, [...cuts, ...scoops.slice(0, -1), { ...dig(t.driveMs, { x: 0.84, z: 2.44 }), tile }])
  const trench = road.tiles[tile]
  expect(dug(trench.bed)).toBe(true)
  for (const [index, stone] of trench.stones.entries())
    if (stone.place === 'exposed') play(road, [{ ...hands('exposed', index), tile }, { ...hands('drop', index), tile }])
  const index = trench.stones.findIndex(s => s.place === 'buried')
  expect(index).toBeGreaterThanOrEqual(0)
  expect(next(trench)).toBe('dig')
  const lift = { ...hands('exposed', index), tile }
  expect(apply(road, lift)).toBe(false)
  expect(apply(road, { ...pound(), tile })).toBe(false)
  play(road, [{ ...dig(t.driveMs, trench.stones[index]), tile }, lift, { ...hands('drop', index), tile }])
  expect(next(trench)).toBe('ram')
})

test('only the held stone can be dropped and only at its own pile', () => {
  const road = start(42)
  const tile = road.tiles[0]
  play(road, route(road).cuts)
  play(road, route(road, 1).cuts)
  expect(apply(road, hands('drop', 0))).toBe(false)
  play(road, [dig(t.driveMs, tile.stones[0]), dig(t.driveMs, tile.stones[1]), hands('exposed', 0)])
  expect(tile.stones[0].place).toBe('carried')
  for (const order of [hands('exposed', 1), hands('slot', 1), hands('drop', 1), { ...hands('drop', 0), tile: 1 }])
    expect(apply(road, order)).toBe(false)
  expect(road.held).toEqual({ tile: 0, index: 0 })
  play(road, [hands('drop', 0)])
  expect(road.held).toBeNull()
  expect(apply(road, hands('drop', 0))).toBe(false)
  expect(tile.stones[0].place).toBe('pile')
  expect(tile.stones.some(s => s.place === 'buried')).toBe(true)
  expect(apply(road, hands('pile', 0))).toBe(false)
  expect(next(tile)).toBe('dig')
})

test('local ramming accumulates blows, flattens the loose bed and leaves distant heights intact', () => {
  const road = start(42)
  const { cuts, scoops, lifts } = route(road)
  play(road, [...cuts, ...scoops, ...lifts])
  const bed = road.tiles[0].bed
  const near = sample(points[0]), far = sample(points[5])
  const distant = bed.heights[far]
  expect(bed.heights[near]).not.toBe(bed.heights[near + 1])
  const volume = { ...bed.removed }
  expect(apply(road, pound({ x: -3, z: 0 }))).toBe(false)
  play(road, [pound()])
  expect(bed.firmness[near]).toBe(0.5)
  expect(bed.firmness[far]).toBe(0)
  expect(bed.heights[far]).toBe(distant)
  play(road, [pound()])
  expect(bed.heights[near]).toBeCloseTo(-t.firmDepth)
  expect(bed.heights[near]).toBe(bed.heights[near + 1])
  expect(bed.removed).toEqual(volume)
  expect(bed.firmness[far]).toBe(0)
  expect(bed.heights[far]).toBe(distant)
  expect(next(road.tiles[0])).toBe('ram')
})

test('extra blows after overlapping areas reach the coverage threshold do nothing', () => {
  const road = start(42)
  const { cuts, scoops, lifts } = route(road)
  play(road, [...cuts, ...scoops, ...lifts])
  const hits = points.flatMap(point => [pound(point), pound(point)])
  play(road, hits.slice(0, -1))
  expect(next(road.tiles[0])).toBe('lay')
  expect(apply(road, hits.at(-1)!)).toBe(false)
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
  const orders = [...route(a, 2).whole, ...cuts, ...scoops, ...lifts, pound()]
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
