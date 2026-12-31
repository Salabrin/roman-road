import { advance, apply, plantAt, stoneAt } from '../src/rules/road.ts'
import type { Road, Order } from '../src/rules/road.ts'
import { cells, inside, patch, rockFace, sample, stride, step } from '../src/rules/bed.ts'
import type { Point } from '../src/rules/bed.ts'
import { walkingSpeed } from '../src/rules/paving.ts'
import { tuning as t } from '../src/tuning.ts'

// Work along the strip in alternating sweeps. Return to the visible
// shallow traces and uncovered stone beds before changing tools.
export function sweep(from: number, end: number, ram: boolean) {
  const spacing = ram ? t.ramWidth * 0.69 : 0.48
  const cols = Math.ceil(t.width/spacing), rows = Math.ceil((end-from)/(ram ? spacing : 0.57))
  const points: Point[] = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = ((c+0.5)/cols-0.5)*t.width
    points.push({ x: r%2 ? -x : x, z: from+(end-from)*(r+0.5)/rows })
  }
  return points
}

export function trace(r: Road, from: number, end: number, ram: boolean) {
  const first = stride*Math.round(from/step)
  const last = stride*(Math.round(end/step)+1)
  let trapped
  for (let i=first;i<last;i++) {
    if (ram ? r.bed.firmness[i] === 1 : r.bed.depth[i] === t.firmDepth) continue
    const p = cells[i]
    const rock = r.buried.find(s => rockFace(s,p))
    if (rock && stoneAt(r,p)) {
      trapped ??= rock
      continue
    }
    if (!stoneAt(r,p)) return p
  }
  if (trapped) {
    let remaining: Point | undefined
    patch(trapped,0.46,0.49,(i,p) => {
      if (!remaining && r.bed.depth[i] < t.firmDepth && !stoneAt(r,p) && plantAt(r,p)<0) remaining = p
    })
    if (remaining) return remaining
    throw Error('Covered '+JSON.stringify(trapped))
  }
}

// Keep time in mutually exclusive buckets. Held sweeps re-aim during
// recovery. Travel while holding stone is counted only under carrying.
export function player(road: Road, timed = false) {
  const times = { clearing:0, digging:0, lifting:0, mining:0, carrying:0, ramming:0, laying:0, walking:0 }
  let orders = 0, ms = 0, speed: number = t.speed, strokes = 0, prints = 0
  const feet = { x: 0, z: -2.7 }
  function spend(job: keyof typeof times, duration: number) {
    if (timed || road.bed.active.size) advance(road,duration)
    times[job] += duration
    ms += duration
  }
  function approach(p: Point, reach = Math.sqrt(t.reach ** 2 - (t.eye + t.firmDepth) ** 2)) {
    const dx = p.x - feet.x, dz = p.z - feet.z, length = Math.hypot(dx,dz)
    let travel = length-reach, duration = 0
    while (travel > 1e-7) {
      speed = walkingSpeed(road,feet,speed,t.stepMs)
      const movement = Math.min(travel, speed*t.stepMs/1000)
      feet.x += dx * movement / length
      feet.z += dz * movement / length
      travel -= movement
      duration += t.stepMs
    }
    if (duration) spend(road.held === null ? 'walking' : 'carrying', duration)
  }
  function send(order: Order) {
    if (!apply(road, order)) throw Error(JSON.stringify(order))
    orders++
  }
  function clear(end: number) {
    for (const [clump, p] of road.plants.entries()) if (p.z < end + 3) while (p.cuts) {
      approach(p)
      spend('clearing',900)
      send({ tool:'billhook', clump })
    }
  }
  const stock = new Set<number>()
  function collect() {
    for (const s of road.loose.slice()) if (!stock.has(s.id) && Math.abs(s.x) < t.width/2+0.45) {
      approach(s)
      spend('lifting',1400)
      send({tool:'hands', target:'loose', id:s.id})
      const point = { x: 3.12, z: 0.5 + stock.size * 0.91, y: 0 }
      // Use the other shoulder where an outcrop would tip a stored
      // stone back onto the working surface.
      if (road.boulders.some(b => Math.hypot(b.x-point.x,b.z-point.z) < t.boulderRadius+t.stoneLength))
        point.x = -3
      approach(point,t.placeRadius-0.01)
      spend('carrying',1400)
      send({tool:'hands', target:'toss', from:feet, point})
      stock.add(s.id)
    }
  }
  function prepare(from: number, end: number, ram = true) {
    clear(end)
    spend('digging',750)
    function work(point: Point, press: boolean) {
      approach(point)
      if (press) {
        const holdMs = Math.round((road.green+t.zoneWidth/2)*t.meterMs)
        spend('ramming',holdMs)
        send({tool:'rammer',point,holdMs,timeMs:ms})
        prints++
        spend('ramming',t.fastBeatMs)
      } else {
        send({tool:'spade',point,from:{...feet},timeMs:ms})
        strokes++
        spend('digging',t.strokeMs)
        collect()
      }
    }
    for (const press of ram ? [false,true] : [false]) {
      if (press) spend('ramming',750)
      for (const p of sweep(from,end,press)) {
        const i = sample(p)
        for (let n=0;n<(press ? 1 : 2);n++) {
          if (press ? road.bed.firmness[i] === 1 : road.bed.depth[i] === t.firmDepth) break
          if (stoneAt(road,p)) break
          work(p,press)
        }
      }
      for(let n=0;;n++) {
        const p = trace(road,from,end,press)
        if (!p) break
        if (n>3000 || !inside(p)) throw Error('Stuck '+JSON.stringify(p))
        work(p,press)
      }
    }
  }
  function mine(b = road.boulders[0], count = 1) {
    approach(b)
    spend('mining',900)
    for (let i = 0; i < count*t.chipsPerStone; i++) {
      send({ tool: 'pick', first: b.first, timeMs: ms })
      spend('mining',t.pickMs)
    }
    spend('mining',750)
  }
  function nearest(point: Point) {
    return road.boulders.reduce((a,b) => Math.abs(a.z-point.z) < Math.abs(b.z-point.z) ? a : b)
  }
  function lay(point: Point) {
    if (!road.loose.length) mine(nearest(point))

    const stone = road.loose.reduce((a,b) => Math.abs(a.z-point.z) < Math.abs(b.z-point.z) ? a : b)
    approach(stone)
    spend('lifting',1400)
    send({ tool: 'hands', target: 'loose', id: stone.id })
    approach(point)
    spend('laying',1400)
    send({ tool: 'hands', target: 'pave', point })
  }
  function pave(from: number, end: number, scattered = false) {
    const points = []
    for (let z = from + t.paverLength / 2; z < end; z += t.paverLength)
      for (let x = (t.paverWidth - t.width) / 2; x < t.width / 2; x += t.paverWidth) points.push({ x, z })
    if (scattered) points.sort((a,b) => Math.sin(17*a.x + 3*a.z) - Math.sin(17*b.x + 3*b.z))
    for (const [i,p] of points.entries()) {
      if (!road.loose.length) {
        const rock = nearest(p)
        mine(rock, Math.min(3,rock.remaining,points.length-i))
      }
      lay(p)
    }
  }
  return { clear, prepare, lay, mine, pave, stats: () => ({ orders, ms, times, strokes, prints }) }
}
