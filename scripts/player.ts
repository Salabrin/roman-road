import { advance, apply, plantAt, stoneAt } from '../src/rules/road.ts'
import type { Road, Order } from '../src/rules/road.ts'
import { patch, cells } from '../src/rules/bed.ts'
import type { Point } from '../src/rules/bed.ts'
import { tuning as t } from '../src/tuning.ts'

// Opt-in player. In rules tests we can issue the same orders without
// waiting for the loose bodies to settle between actions.
export function player(road: Road, timed = false) {
  let orders = 0, ms = 0, carrying = 0, previous = 0
  const feet = { x: 0, z: -2.7 }
  function approach(p: Point, aim: number, reach = Math.sqrt(t.reach ** 2 - (t.eye + t.firmDepth) ** 2)) {
    const dx = p.x - feet.x, dz = p.z - feet.z
    const travel = Math.max(0, Math.hypot(dx, dz) - reach)
    if (travel) {
      feet.x += dx * travel / (travel + reach)
      feet.z += dz * travel / (travel + reach)
    }
    if (road.held !== null) carrying += travel / t.speed
    ms += aim + travel / t.speed * 1000
  }
  function send(order: Order) {
    if (timed) advance(road, ms - previous)
    previous = ms
    if (!apply(road, order)) throw Error(JSON.stringify(order))
    orders++
  }
  function clear(end: number) {
    for (const [clump, p] of road.plants.entries()) if (p.z < end + 3) while (p.cuts) {
      approach(p, 900)
      send({ tool: 'billhook', clump })
    }
  }
  let stock = 0
  function collect() {
    for (const s of road.loose.slice()) if (Math.abs(s.x) < t.width / 2 + 0.45) {
      approach(s, 1400)
      send({ tool: 'hands', target: 'loose', id: s.id })
      const point = { x: 3.12, z: 0.5 + stock++ * 0.91, y: 0 }
      approach(point, 1400, t.placeRadius - 0.01)
      send({ tool: 'hands', target: 'toss', from: feet, point })
    }
  }
  function prepare(from: number, end: number, ram = true) {
    clear(end)
    const { depth, firmness } = road.bed
    const indices: number[] = []
    patch({ x: 0, z: (from + end) / 2 }, t.width / 2, (end - from) / 2, i => indices.push(i))
    ms += 750
    // Sweep from the first unfinished sample, aiming a little ahead.
    for (const i of indices) {
      const p = cells[i]
      for (let n = 0; depth[i] < t.firmDepth; n++) {
        if (n > 20) throw Error('Stuck at ' + JSON.stringify(p))
        const blocked = road.buried.find(s => Math.abs(s.x - p.x) < 0.35 && Math.abs(s.z - p.z) < 0.35)
        const base = blocked ?? p
        const point = [
          { x: Math.min(1.9, base.x + 0.53), z: Math.min(t.length, base.z + 0.51) },
          ...Array.from({length: 12}, (_, j) => ({
            x: base.x + Math.cos(j * Math.PI / 6) * 0.57, z: base.z + Math.sin(j * Math.PI / 6) * 0.57,
          })), p,
        ].find(q => Math.abs(q.x) <= t.width / 2 && q.z >= 0 && q.z <= t.length &&
          !stoneAt(road, q) && plantAt(road, q) < 0)!
        approach(point, n ? 0 : 900)
        send({ tool: 'spade', point, timeMs: ms })
        ms += t.strokeMs
        collect()
      }
    }
    if (!ram) return
    ms += 750
    for (const i of indices) if (firmness[i] < 1) {
      const p = cells[i]
      const point = { x: Math.min(1.65, p.x + 0.8), z: Math.min(t.length, p.z + 0.85) }
      const holdMs = (road.green + t.zoneWidth / 2) * t.meterMs
      approach(point, 900 + holdMs)
      send({ tool: 'rammer', point, holdMs, timeMs: ms })
      ms += t.fastBeatMs
    }
    ms += 750
  }
  function mine(b = road.boulders[0]) {
    approach(b, 900)
    for (let i = 0; i < t.chipsPerStone; i++) {
      send({ tool: 'pick', first: b.first, timeMs: ms })
      ms += t.pickMs
    }
    ms += 750
  }
  function lay(point: Point) {
    if (!road.loose.length) mine(road.boulders.reduce((a,b) => Math.abs(a.z-point.z) < Math.abs(b.z-point.z) ? a : b))
    if (timed) {
      advance(road, ms - previous)
      previous = ms
    }
    const stone = road.loose.reduce((a,b) => Math.abs(a.z-point.z) < Math.abs(b.z-point.z) ? a : b)
    approach(stone, 1400)
    send({ tool: 'hands', target: 'loose', id: stone.id })
    approach(point, 1400)
    send({ tool: 'hands', target: 'pave', point })
  }
  function pave(from: number, end: number, scattered = false) {
    const points = []
    for (let z = from + t.paverLength / 2; z < end; z += t.paverLength)
      for (let x = (t.paverWidth - t.width) / 2; x < t.width / 2; x += t.paverWidth) points.push({ x, z })
    if (scattered) points.sort((a,b) => Math.sin(17*a.x + 3*a.z) - Math.sin(17*b.x + 3*b.z))
    for (const p of points) lay(p)
  }
  return { clear, prepare, lay, mine, pave, stats: () => ({ orders, ms, carrying }) }
}
