import { expect, test } from 'vitest'
import { advance, apply, start, type Order, type Road } from '../src/rules/road.ts'
import { covered, pavedLength, finished } from '../src/rules/paving.ts'
import { tuning as t } from '../src/tuning.ts'
import { player } from '../scripts/player.ts'

const pave = (point: {x:number,z:number}): Order => ({ tool: 'hands', target: 'pave', point })
function play(road: Road, orders: Order[]) {
  for (const order of orders) expect(apply(road, order), JSON.stringify(order)).toBe(true)
}

const seeds = [0, 1, 13, 42, 123456789, 0xffffffff]
for (const seed of seeds) {
  for (const scattered of [false,true]) test('finish from orders ' + seed + ', scattered ' + scattered, { timeout: 90000 }, () => {
    const road = start(seed), bot = player(road)
    bot.prepare(0, t.length)
    bot.pave(0, t.length, scattered)
    expect(new Set(road.paving.map(s => s.id)).size).toBe(60)
    expect(road.paving.every(s=>road.physics.blows(s.id)===t.dressBlows)).toBe(true)
    expect(pavedLength(road)).toBeCloseTo(t.length)
    expect(finished(road)).toBe(true)
    expect(road.paving.some(p=>covered(road,p))).toBe(false)
    const s = road.paving[31]
    play(road, [{ tool: 'hands', target: 'paved', id: s.id }])
    expect(finished(road)).toBe(false)
    play(road, [pave(s)])
    expect(finished(road)).toBe(true)
  })
}

test('every order and fixed step replays the same excavations, supply, piles and free placements', { timeout:30000 }, () => {
  function run() {
    const r = start(42), bot = player(r,true)
    bot.prepare(0,9)
    bot.pave(0,9,true)
    bot.mine()
    advance(r,2300)
    const { bed, plants, buried, boulders, loose, green, paving, soil } = r
    return { depth:bed.depth, firmness:bed.firmness, heights:bed.heights, plants, buried,
      boulders, loose, green, paving, soil, blows:paving.map(s=>r.physics.blows(s.id)) }
  }
  expect(run()).toEqual(run())
})
