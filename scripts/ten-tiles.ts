import { apply, finished, meterAt, start } from '../src/rules/road.ts'
import type { Order } from '../src/rules/road.ts'
import { tuning as t } from '../src/tuning.ts'

// Keep the original estimates for aiming, turning, tool changes and walking.
const pace = { aim: 900, turn: 1400, change: 750, move: 2000 }
const road = start(t.seed)
let orders = 0
let elapsed = 0
function send(order: Order, ms: number) {
  if (!apply(road, order)) throw new Error(JSON.stringify(order))
  orders++
  elapsed += ms
}

// The bot sweeps two rows. There are no prescribed dig or ram points in the rules.
const sweep = [0.9, 2.7].flatMap(z => [-1.6, 0, 1.6].map(x => ({ x, z })))
for (let tile = 0; tile < 10; tile++) {
  const { plants, stones } = road.tiles[tile]
  for (const [clump, plant] of plants.entries())
    while (plant.cuts > 0) send({ tile, tool: 'billhook', clump }, pace.aim)
  elapsed += pace.change
  for (const point of sweep) {
    const hold = t.fillMs * 0.8
    send({ tile, tool: 'spade', point, meter: meterAt(hold) }, pace.aim + hold)
  }
  elapsed += pace.change
  for (const index of stones.keys())
    send({ tile, tool: 'hands', target: 'exposed', index }, pace.aim)
  elapsed += pace.change
  for (const point of sweep)
    send({ tile, tool: 'rammer', point, heldMs: t.ramMs }, pace.aim + t.ramMs)
  elapsed += pace.change
  for (const index of stones.keys()) {
    send({ tile, tool: 'hands', target: 'pile', index }, pace.turn)
    send({ tile, tool: 'hands', target: 'slot', index }, pace.turn)
  }
  elapsed += pace.change + pace.move
}
if (finished(road) !== 10) throw new Error('Incomplete road')
console.log(`${orders} orders sent, ${elapsed / 10000} simulated seconds per tile, ${finished(road)} tiles finished`)
