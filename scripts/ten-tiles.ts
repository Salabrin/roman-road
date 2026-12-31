import { rockScale } from '../src/rules/supply.ts'
import { advance, apply, finished, start } from '../src/rules/road.ts'
import type { Order } from '../src/rules/road.ts'
import type { Point } from '../src/rules/bed.ts'
import { tuning as t } from '../src/tuning.ts'

const pace = { aim: 900, turn: 1400, change: 750 }
const road = start(t.seed)
let orders = 0
let elapsed = 0, carrying = 0
const feet = { x: 0, z: -2.7 }

// Walk just far enough to reach the target. Account for the depth of the
// bed, even on partly dug ground. Travel includes moving to the next tile.
function approach(p: Point, depth: number, aim: number, sweeping = false, place = false, waypoint = false) {
  const dx = p.x - feet.x, dz = p.z - feet.z
  const d = Math.hypot(dx, dz)
  const radius = waypoint ? 0 : place ? t.placeRadius - 0.01 : Math.sqrt(t.reach ** 2 - (t.eye + depth) ** 2)
  const walk = Math.max(0, d - radius)
  if (walk) {
    for (const rock of road.boulders) {
      const along = Math.min(walk, Math.max(0, ((rock.x - feet.x) * dx + (rock.z - feet.z) * dz) / d))
      const gap = Math.hypot(rock.x - feet.x - dx * along / d, rock.z - feet.z - dz * along / d)
      if (gap < t.boulderRadius * rockScale(rock) + t.playerRadius) throw new Error('Blocked route ' + orders)
    }
    feet.x += dx * walk / d
    feet.z += dz * walk / d
    if (Math.abs(feet.x) > t.walkX) throw new Error('Outside verge ' + orders)
  }
  // Budget travel separately except while sweeping between held strokes.
  const travel = walk / t.speed * 1000
  if (road.held !== null) carrying += travel
  elapsed += sweeping ? Math.max(aim, travel) : aim + travel
}
let previous = 0
function send(order: Order) {
  advance(road, elapsed - previous)
  previous = elapsed
  if (!apply(road, order)) throw new Error(JSON.stringify(order))
  orders++
}

const sweep = [0.9, 2.7].flatMap((z, i) => (i ? [1.6, 0, -1.6] : [-1.6, 0, 1.6]).map(x => ({ x, z })))
const ramPoints = [0.9, 2.7].flatMap((z, i) => (i ? [1.2, -1.2] : [-1.2, 1.2]).map(x => ({ x, z })))
for (let tile = 0; tile < 10; tile++) {
  const { plants, stones } = road.tiles[tile]
  const world = (p: Point) => ({ x: p.x, z: p.z + tile * t.length })
  for (const [clump, plant] of plants.entries())
    while (plant.cuts > 0) {
      approach(world(plant), 0, pace.aim)
      send({ tile, tool: 'billhook', clump })
    }
  elapsed += pace.change
  for (const [i, point] of sweep.entries()) {
    // After aiming the first stroke the bot holds and sweeps.
    approach(world(point), t.firmDepth, i ? t.strokeMs : pace.aim, i > 0)
    send({ tile, tool: 'spade', point, timeMs: elapsed })
  }
  elapsed += t.strokeMs
  elapsed += pace.change
  // Choose a nearby verge for each stone. These points are bot strategy only.
  const counts = [0, 0]
  const carried = stones.slice().sort((a, b) => a.x - b.x).map(stone => {
    const side = stone.x < 0 ? -1 : 1
    const n = counts[side < 0 ? 0 : 1]++
    const point = world({ x: side * (3 + Math.floor(n / 4) * 0.8), z: [1.35, 2.22, 0.49, 3.08][n % 4] })
    if (road.boulders.some(b => Math.hypot(point.x - b.x, point.z - b.z) < t.boulderRadius + t.stoneLength)) {
      point.z = tile * t.length + 1.35
    }
    approach(world(stone), t.firmDepth, pace.turn)
    send({ tool: 'hands', target: 'exposed', tile, id: stone.id })
    approach(point, 0, pace.turn, false, true)
    send({ tool: 'hands', target: 'toss', from: feet, point: { ...point, y: 0 } })
    return stone.id
  })
  elapsed += pace.change
  for (const [area, point] of ramPoints.entries()) {
    approach(world(point), t.firmDepth, pace.aim)
    // Alternate one centred release and two ordinary taps by area.
    const green = area % 2 === 0
    for (let hit = 0; hit < (green ? 1 : t.blows); hit++) {
      const holdMs = green ? (road.green + t.zoneWidth / 2) * t.meterMs : 0
      elapsed += holdMs
      send({ tile, tool: 'rammer', point, holdMs, timeMs: elapsed })
      elapsed += green ? t.fastBeatMs : t.ramBeatMs
    }
  }
  elapsed += pace.change
  // Mine exactly the local shortfall. Keep the same aim while holding
  // the pick and budget each swing before switching back to hands.
  const rock = road.boulders.find(b => tile >= b.first && tile < b.first + b.span)!
  const dugCount = carried.length
  approach(rock, 0, pace.aim)
  while (carried.length < t.slots) {
    carried.push(rock.nextStone)
    for (let i = 0; i < t.chipsPerStone; i++) {
      send({ tool: 'pick', first: rock.first, timeMs: elapsed })
      elapsed += t.pickMs
    }
  }
  elapsed += pace.change
  const slots = [0, 3, 1, 4, 2, 5]
  for (const [i, id] of carried.entries()) {
    advance(road, elapsed - previous)
    previous = elapsed
    const stone = road.loose.find(s => s.id === id)!
    // Approach mined stone from the road edge on both legs. A straight
    // diagonal across the face can run through the outcrop.
    const verge = { x: Math.sign(stone.x) * t.width / 2, z: stone.z }
    const mined = i >= dugCount
    if (mined) approach(verge, 0, 0, false, false, true)
    approach(stone, 0, pace.turn)
    send({ tool: 'hands', target: 'loose', id })
    if (mined) approach(verge, 0, 0, false, false, true)
    const index = slots[i]
    approach(world({ x: (index % 3 - 1) * 1.6, z: index < 3 ? 0.9 : 2.7 }), t.firmDepth, pace.turn)
    send({ tile, tool: 'hands', target: 'slot', index })
  }
  elapsed += pace.change
}
if (finished(road) !== 10) throw new Error('Incomplete road')
console.log(`${orders} orders sent, ${Number((elapsed / 10000).toFixed(2))} simulated seconds per tile, ${finished(road)} tiles finished, ${(carrying / 1000).toFixed(2)} seconds walking with stone`)
