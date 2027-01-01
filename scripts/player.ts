import { advance, apply, plantAt, stoneAt } from '../src/rules/road.ts'
import type { Road, Order } from '../src/rules/road.ts'
import { cells, inside, patch, rockFace, sample, stride, step } from '../src/rules/bed.ts'
import type { Point } from '../src/rules/bed.ts'
import { heightAt, walkStep } from '../src/rules/walking.ts'
import { rockScale } from '../src/rules/supply.ts'
import { cover } from '../src/rules/soil.ts'
import { walkingSpeed, readiness } from '../src/rules/paving.ts'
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
    if (ram ? r.bed.firmness[i] === 1 : r.bed.depth[i] === t.firmDepth && !cover(r,cells[i])) continue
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
  const times = { clearing:0, digging:0, lifting:0, mining:0, dressing:0, carrying:0, ramming:0, laying:0, walking:0 }
  let orders = 0, ms = 0, speed: number = t.speed, strokes = 0, prints = 0
  const feet = { x: 0, z: -2.7 }
  function spend(job: keyof typeof times, duration: number) {
    if (timed || job === 'dressing' || job === 'mining' || road.bed.active.size || road.soil.active.size || road.soil.flights.length) advance(road,duration)
    times[job] += duration
    ms += duration
  }
  function approach(p: Point, reach?:number) {
    let duration=0, detour=0
    for (;;) {
      const dx=p.x-feet.x, dz=p.z-feet.z, length=Math.hypot(dx,dz)
      const dy=t.eye+heightAt(road,feet)-heightAt(road,p)
      const travel=length-(reach ?? Math.sqrt(Math.max(0,t.reach**2-dy**2)))
      if(travel<1e-7) break
      speed = walkingSpeed(road,feet,speed,t.stepMs)
      const movement = Math.min(travel, speed*t.stepMs/1000)
      // Skirt a steep bank along the contour, then resume the approach.
      const {x,z}=feet
      const heading=Math.atan2(dx,dz)
      for(const turn of [0,1,-1,2,-2,3,-3,4,-4]){
        const angle=heading+turn*Math.PI/8
        walkStep(road,feet,Math.sin(angle)*movement,Math.cos(angle)*movement)
        if(Math.hypot(feet.x-x,feet.z-z)>movement*0.05){
          if(turn) detour++
          break
        }
      }
      if(detour>300) throw Error('Blocked '+JSON.stringify({feet,p,reach}))
      duration += t.stepMs
      if(duration>30000) throw Error('Cannot approach '+JSON.stringify({feet,p,reach}))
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
      // Store the finds behind the start, away from both spoil banks.
      const point = { x: (stock.size%9-4)*0.88, z: -0.78 - Math.floor(stock.size/9)*0.92, y: 0 }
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
      if (press) {
        approach(point)
        const holdMs = Math.round((road.green+t.zoneWidth/2)*t.meterMs)
        spend('ramming',holdMs)
        send({tool:'rammer',point,holdMs,timeMs:ms})
        prints++
        spend('ramming',t.fastBeatMs)
      } else {
        // Work outward. Near a rock, angle the throw past the nearer end
        // instead of building a pile in the narrow gap beside the bed.
        let sign=point.x<0 ? -1:1
        const rock=road.boulders.find(b=>sign*b.x>0 && Math.abs(b.z-point.z)<2.2)
        if(rock && Math.abs(point.x)<0.19) sign=-sign
        const tilt=rock && sign*rock.x>0 ? (point.z<rock.z?-1:1) * Math.min(1,Math.abs(point.x)*0.64) : 0
        const reach=Math.min(1.5,Math.abs(point.x)+0.06)
        approach({x:point.x-sign*reach,z:point.z-tilt*reach},0)
        send({tool:'spade',point,from:{...feet},timeMs:ms})
        if (road.soil.flights.slice(-t.throwCount).some(inside))
          throw Error('Missed verge at '+JSON.stringify(point))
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
      // Compare both acceptance rules on the same ground after the first
      // rolling pass, before the bot goes back for individual traces.
      if (press && timed) {
        for(let z=from+t.paverLength/2;z<end;z+=t.paverLength)
          for(let x=-t.paverWidth;x<=t.paverWidth;x+=t.paverWidth) {
            const a=readiness(road,{x,z})
            if(a.previousOK) beforeOld++
            if(!a.high && a.ready>=t.readyShare*a.total) beforeNew++
          }
      }
      if (!press) spend('digging',t.throwMs+t.castMs)
      for(let n=0;;n++) {
        const p = trace(road,from,end,press)
        if (!p) {
          if (!press && road.soil.flights.length) {spend('digging',t.throwMs+t.castMs);continue}
          break
        }
        if (n>3000 || !inside(p)) throw Error('Stuck '+JSON.stringify(p))
        work(p,press)
      }
    }
  }
  function mine(b = road.boulders[0], count = 1) {
    approach(b)
    spend('mining',900)
    for (let i = 0; i < count*t.chipsPerStone; i++) {
      const scale = rockScale(b)
      // Strike toward the nearer end of a right-hand outcrop to
      // keep new blocks off the prepared bed on that narrow shoulder.
      const radius = t.boulderRadius*scale
      const side = b.x>0 ? Math.sign(feet.z-b.z || 1) : 0
      const point = {x:b.x - Math.sign(b.x)*radius*Math.sqrt(1-side*side),
        y:t.boulderHeight*scale*0.38, z:b.z+side*radius}
      send({ tool: 'pick', first: b.first, point, timeMs: ms })
      spend('mining',t.pickMs)
    }
    spend('mining',750)
  }
  function nearest(point: Point) {
    return road.boulders.reduce((a,b) => Math.abs(a.z-point.z) < Math.abs(b.z-point.z) ? a : b)
  }
  let forgiven=0, beforeOld=0, beforeNew=0
  function dress(stone: Road['loose'][number]) {
    // A block can settle beyond the walk limit on the far side of the
    // rock. Walk around the road-facing side before reaching out for it.
    const rock=road.boulders.find(b=>stone.x>t.walkX && b.x>0 &&
      Math.abs(stone.z-b.z)<3 && (stone.z-b.z)*(feet.z-b.z)<0)
    if(rock){
      approach({x:1.7,z:feet.z},0.1)
      approach({x:1.7,z:rock.z+Math.sign(stone.z-rock.z)*2.2},0.1)
    }
    approach(stone)
    while(road.physics.blows(stone.id)<t.dressBlows){
      for(let i=0;!road.physics.canDress(stone.id);i++){
        if(i===60) throw Error('Unsettled '+JSON.stringify(stone))
        spend('dressing',100)
      }
      send({tool:'hammer',id:stone.id,timeMs:ms})
      spend('dressing',t.hammerMs)
    }
  }
  function lay(point: Point) {
    if (!road.loose.length) mine(nearest(point))

    const stone = road.loose.reduce((a,b) => Math.abs(a.z-point.z) < Math.abs(b.z-point.z) ? a : b)
    dress(stone)
    spend('lifting',1400)
    send({ tool: 'hands', target: 'loose', id: stone.id })
    approach(point)
    spend('laying',1400)
    const {previousOK}=readiness(road,point)
    if (!previousOK) forgiven++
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
  return { clear, prepare, dress, lay, mine, pave, stats: () => ({ orders, ms, times, strokes, prints, forgiven, beforeOld, beforeNew }) }
}
