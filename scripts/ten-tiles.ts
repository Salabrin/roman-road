import { apply, finished, meterAt, start } from '../src/rules/road.ts'
import type { Order } from '../src/rules/road.ts'
import { tuning as t } from '../src/tuning.ts'

// Model deliberate aiming, turning to the pile, changing tools and walking.
// These are the player's delays, never enforced by the game.
const pace = { aim: 900, turn: 1400, change: 750, move: 2000 }
const road = start(42)
let orders = 0
let elapsed = 0
function send(order: Order, ms: number) {
  if (!apply(road, order)) throw new Error(JSON.stringify(order))
  orders++
  elapsed += ms
}

for (let tile = 0; tile < 10; tile++) {
  for (let clump = 0; clump < t.clumps; clump++)
    send({ tile, tool: 'billhook', clump }, pace.aim)
  elapsed += pace.change
  for (let bump = 0; bump < t.bumps; bump++)
    send({ tile, tool: 'rammer', bump, heldMs: t.levelMs }, pace.aim + t.levelMs)
  elapsed += pace.change
  for (let scoop = 0; scoop < t.scoops; scoop++) {
    const hold = t.fillMs * 0.8
    send({ tile, tool: 'spade', meter: meterAt(hold) }, pace.aim + hold)
  }
  elapsed += pace.change
  for (let index = 0; index < t.slots; index++) {
    send({ tile, tool: 'hands', target: 'pile', index }, pace.turn)
    send({ tile, tool: 'hands', target: 'slot', index }, pace.turn)
  }
  elapsed += pace.change + pace.move
}
if (finished(road) !== 10) throw new Error('Incomplete road')
console.log(`${orders} orders sent, ${elapsed / 10000} simulated seconds per tile, ${finished(road)} tiles finished`)
