import { expect, test } from 'vitest'
import { apply, finished, meterAt, next, start } from '../src/rules/road.ts'
import type { Order } from '../src/rules/road.ts'
import { tuning as t } from '../src/tuning.ts'

const cuts: Order[] = Array.from({ length: t.clumps }, (_, clump) =>
  ({ tile: 3, tool: 'billhook', clump }))
const levels: Order[] = Array.from({ length: t.bumps }, (_, bump) =>
  ({ tile: 3, tool: 'rammer', bump, heldMs: t.levelMs }))
const dig = (meter: number): Order => ({ tile: 3, tool: 'spade', meter })
const stone = (target: 'pile' | 'slot', index: number): Order => ({ tile: 3, tool: 'hands', target, index })
const trench = [...cuts, ...levels, ...Array<Order>(t.scoops).fill(dig(0.8))]
const whole = [...trench, ...Array.from({ length: t.slots }, (_, i) =>
  [stone('pile', i), stone('slot', i)]).flat()]

function replay(orders: Order[]) {
  const road = start(42)
  for (const order of orders) expect(apply(road, order)).toBe(true)
  return road
}

test('forty independent grass tiles and one cut per clump', () => {
  const road = start(42)
  expect(road.tiles).toHaveLength(40)
  expect(road.tiles.every(tile => tile.ground === 'grass' && next(tile) === 'clear')).toBe(true)
  for (const order of [levels[0], dig(0.8), stone('pile', 0), { ...cuts[0], tile: -1 }])
    expect(apply(road, order)).toBe(false)
  for (const cut of cuts) {
    expect(apply(road, cut)).toBe(true)
    expect(apply(road, cut)).toBe(false)
  }
  expect(next(road.tiles[3])).toBe('level')
  expect(next(road.tiles[2])).toBe('clear')
})

test('holding accumulates separately and excess time never spills over', () => {
  const road = replay(cuts)
  const pound = (bump: number, heldMs: number) => apply(road, { tile: 3, tool: 'rammer', bump, heldMs })
  expect(pound(0, -1)).toBe(false)
  expect(pound(0, 600)).toBe(true)
  expect(pound(1, 2400)).toBe(true)
  expect(pound(1, 1)).toBe(false)
  expect(road.tiles[3].levelMs).toEqual([600, 1500, 0, 0])
  expect(apply(road, dig(0.8))).toBe(false)
  for (const bump of [0, 2, 3]) pound(bump, t.levelMs)
  expect(next(road.tiles[3])).toBe('dig')
  expect(pound(0, 1)).toBe(false)
})

test('early and late give half, both edges give full, depth caps at six', () => {
  const road = replay([...cuts, ...levels])
  for (const [meter, total] of [[0.69, 0.5], [meterAt(t.fillMs * 2), 1], [0.7, 2], [0.9, 3],
    [0, 3.5], [0.75, 4.5], [0.8, 5.5], [0.8, 6]]) {
    expect(apply(road, dig(meter))).toBe(true)
    expect(road.tiles[3].scoops).toBe(total)
  }
  expect(next(road.tiles[3])).toBe('lay')
  expect(apply(road, dig(0.7))).toBe(false)
})

test('carry one, place only in empty slots, finish once', () => {
  const road = replay(trench)
  expect(apply(road, stone('slot', 1))).toBe(false)
  expect(apply(road, stone('pile', 0))).toBe(true)
  expect(apply(road, stone('pile', 1))).toBe(false)
  expect(road.tiles[3].pile[0]).toBe(false)
  expect(apply(road, stone('slot', 1))).toBe(true)
  expect(apply(road, stone('pile', 0))).toBe(false)
  expect(apply(road, stone('pile', 1))).toBe(true)
  expect(apply(road, stone('slot', 1))).toBe(false)
  expect(road.carrying).toBe(true)
  expect(apply(road, stone('slot', 0))).toBe(true)
  for (const order of whole.slice(trench.length + 4)) expect(apply(road, order)).toBe(true)
  expect(finished(road)).toBe(1)
  expect(road.carrying).toBe(false)
  for (const order of whole) expect(apply(road, order)).toBe(false)
  expect(finished(road)).toBe(1)
})

test('carrying stones between trenches never strands a tile', () => {
  const road = replay([...trench, ...trench.map(order => ({ ...order, tile: 4 }))])
  for (let i = 0; i < t.slots; i++) {
    expect(apply(road, stone('pile', i))).toBe(true)
    expect(apply(road, { ...stone('slot', i), tile: 4 })).toBe(true)
  }
  expect(finished(road)).toBe(1)
  for (const order of whole.slice(trench.length)) expect(apply(road, order)).toBe(true)
  expect(finished(road)).toBe(2)
})

test('same seed and orders replay exactly, including partial work', () => {
  const orders = [...whole, ...cuts.slice(1).map(order => ({ ...order, tile: 0 }))]
  expect(replay(orders)).toEqual(replay(orders))
})

test('all forty can be completed in reverse order', () => {
  const road = start(13)
  for (let tile = 39; tile >= 0; tile--)
    for (const order of whole) expect(apply(road, { ...order, tile })).toBe(true)
  expect(finished(road)).toBe(40)
})
