import { tuning as t } from '../tuning.ts'

export type Point = { x: number, z: number }
export type Embedded = Point & { id: number, vertices:Point[], y: number, height:number, tilt: number, exposure: number }
export const step = t.width / t.across
export const extent = t.width/2+t.verge
export const stride = 1+Math.round(2*extent/step)
export const apronRows = Math.round(t.apron/step)
export const lastRow = t.along+2*apronRows
export const xAt = (column: number) => (column-(stride-1)/2)*step
export const zAt = (row: number) => (row-apronRows)*step
const clamp=(x:number, end:number)=>Math.max(0,Math.min(end,x))
export const sample = (p: Point) => clamp(Math.round(p.z/step)+apronRows,lastRow)*stride +
  clamp(Math.round((p.x+extent)/step),stride-1)
export const cells = Array.from({ length: stride * (lastRow + 1) }, (_, i) => ({
  x: xAt(i % stride), z: zAt(Math.floor(i / stride)),
}))

// Spatial cache boundaries only. Neighbouring meshes and heightfields
// read the same row of samples, including the normals on each side.
export const rows = 32
export const span = step * rows
export function makeGround(phase: number) {
  const relief=new Float64Array(cells.length)
  for(let i=0;i<cells.length;i++){
    const {x,z}=cells[i]
    relief[i]=t.looseRelief *
    (0.5 + 0.22 * Math.sin(11*x + 5*z + phase + Math.cos(8*z)) +
      0.18 * Math.cos(14*z - 6*x - phase + Math.sin(7*x)) + 0.1 * Math.sin(887*x + 111*z*z))
  }
  return {
    chunks:new Uint32Array(lastRow/rows*(stride-1)/t.across),
    // Distance to the nearest impression edge, retained where another
    // blow overlaps it. Visual detail only, never tested for firmness.
    impression: new Float32Array(cells.length).fill(step*2),
    active: new Set<number>(), rim: new Float64Array(cells.length),
    packed:new Uint8Array(cells.length),clods:new Uint8Array(cells.length), skimmed:new Uint8Array(cells.length),
    relief, heights: new Float64Array(cells.length), depth: new Float64Array(cells.length),
    firmness: new Float64Array(cells.length), revisions: new Uint32Array(lastRow / rows),
  }
}
export type Bed = ReturnType<typeof makeGround>

export function patch(p: Point, w: number, d: number, visit: (i: number, q: Point) => void) {
  const left = Math.max(0, Math.ceil((p.x + extent - w) / step - 1e-8))
  const right = Math.min(stride-1, Math.floor((p.x + extent + w) / step + 1e-8))
  const last = Math.min(lastRow, apronRows+Math.floor((p.z + d) / step + 1e-8))
  for (let row = Math.max(0, apronRows+Math.ceil((p.z - d) / step - 1e-8)); row <= last; row++)
    for (let col = left; col <= right; col++) {
      const i = row * stride + col
      visit(i, cells[i])
    }
}

// Clip the vertical ray against the caps and every side of the tilted
// prism. At a fixed world X, local X varies with the height of the ray.
export function rockFace(s:Embedded,p:Point){
  const dx=p.x-s.x,z=p.z-s.z
  if(Math.abs(z)>t.slabMax || Math.abs(dx)>t.slabMax)return
  const c=Math.cos(s.tilt),k=Math.sin(s.tilt)
  let top=(dx*k+s.height/2)/c,bottom=(dx*k-s.height/2)/c
  for(let i=0;i<s.vertices.length;i++){
    const a=s.vertices[i],b=s.vertices[(i+1)%s.vertices.length]
    const cross=(b.x-a.x)*(z-a.z)-(b.z-a.z)*(dx*c-a.x)
    const slope=(b.z-a.z)*k
    if(slope>0)top=Math.min(top,cross/slope)
    else if(slope<0)bottom=Math.max(bottom,cross/slope)
    else if(cross<0)return
    if(bottom>=top)return
  }
  return {top:top+s.y,bottom:bottom+s.y}
}

export function exposure(bed: Bed, s: Embedded, accepts:(q:Point)=>boolean=()=>true) {
  let count = 0, sum = 0, covered = false, touched=false
  patch(s, t.stoneWidth / 2 + step * 2, t.stoneLength / 2 + step * 2, (i, p) => {
    if(!accepts(p))return
    const face = rockFace(s, p)
    if (face) {
      touched=true
      if (bed.depth[i] < Math.min(t.firmDepth,-face.top)) covered = true
    } else {
      // Only the flank above the hard floor can be dug free.
      const cover=-s.y-s.height/2
      sum += Math.max(0, Math.min(1, (bed.depth[i]-cover)/(t.firmDepth-cover)))
      count++
    }
  })
  s.exposure = touched && count ? sum / count : 0
  return !covered && s.exposure >= t.releaseShare
}

// Grid samples represent half as much ground at a verge or end.
export function area(i: number) {
  const edge = i % stride === 0 || i % stride === stride-1
  return step ** 2 * (edge ? 0.5 : 1) * (i < stride || i >= cells.length - stride ? 0.5 : 1)
}

export function update(bed: Bed, i: number, height?: number) {
  const dent=bed.packed[i] ? t.dent*bed.firmness[i] : 0
  const texture=bed.clods[i]?t.pickClod:0
  bed.heights[i] = height ?? -bed.depth[i]-dent + (1-bed.firmness[i]) *
    ((bed.skimmed[i]||bed.packed[i]?0:bed.relief[i])+texture) + bed.rim[i]
  const row = Math.floor(i / stride), col=i%stride
  for(let z=Math.max(0,Math.floor((row-3)/rows));z<=Math.min(lastRow/rows-1,Math.floor((row+3)/rows));z++)
    for(let x=Math.max(0,Math.floor((col-3)/t.across));x<=Math.min((stride-1)/t.across-1,Math.floor((col+3)/t.across));x++)
      bed.chunks[z*((stride-1)/t.across)+x]++
  for (let j = Math.max(0, Math.floor((row - 2) / rows)); j <= Math.min(bed.revisions.length-1, Math.floor((row+2)/rows)); j++)
    bed.revisions[j]++
}

export const digRadius = Math.hypot(t.digWidth, t.digLength) * (1 + t.raggedness) / 2 + step
export const ramRadius = t.ramWidth / 2

// Rounded, uneven blade corners. Forward is away from the player.
// Negative values mark the narrow band of displaced spoil outside the cut.
export function wedge(at: Point, from: Point, seed: number) {
  const angle = Math.atan2(at.x-from.x, at.z-from.z)
  const sin = Math.sin(angle), cos = Math.cos(angle)
  const phase = seed * (Math.PI * 2 / 4294967296)
  return (p: Point) => {
    const dx = p.x-at.x, dz = p.z-at.z
    const side = (dx*cos - dz*sin) * 2 / t.digWidth
    const forward = (dx*sin + dz*cos) * 2 / t.digLength
    const a = Math.atan2(forward, side)
    const edge = 1 + t.raggedness * (0.6*Math.sin(7*a + phase) + 0.4*Math.cos(13*a - 3*phase))
    const r = (side**4 + forward**4)**0.25 / edge
    if (r > 1) return Math.min(0, (r-1)*5-1)
    return Math.max(0, Math.min(1, (1-r)*9, (1+forward/edge)*1.48))
  }
}

export function brush(bed: Bed, at: Point, power: number, rocks: Embedded[], blocked: (p: Point) => boolean,
  from: Point, seed: number, pick=false) {
  const radius = pick?t.pickRadius:power ? ramRadius + step : digRadius
  const bite = wedge(at, from, seed)
  let volume = 0, moved = false
  const lip: [number, number][] = []
  patch(at, radius, radius, (i,p) => {
    const dist = Math.hypot(p.x-at.x, p.z-at.z)
    if (dist > radius || blocked(p)) return
    const before = bed.depth[i]
    const face = rocks.map(s => rockFace(s,p)).find(Boolean)
    if (face && before >= -face.top) return
    if(pick){
      if(before===t.firmDepth && bed.firmness[i]) bed.skimmed[i]=1
      bed.packed[i]=0
      bed.clods[i]=1
      bed.firmness[i]=bed.rim[i]=0
      bed.impression[i]=step*2
      update(bed,i)
    } else if (power) {
      if (bed.firmness[i] === 1) {
        if(dist<=ramRadius){
          // As on the first blow, keep print distances in the earth range.
          bed.impression[i]=Math.min(bed.impression[i],ramRadius-dist)
          update(bed,i)
        }
        return
      }
      if (dist > ramRadius) {
        lip.push([i, t.ramRim * (1 - (dist-ramRadius)/step)])
        return
      }
      bed.packed[i]=Number(before<t.firmDepth)
      bed.clods[i]=0
      bed.firmness[i] = before===t.firmDepth && dist<=t.ramCore ? 1 : Math.min(1, bed.firmness[i] + power / t.blows)
      bed.rim[i] = 0
      update(bed,i)
    } else {
      const weight = bite(p)
      if (weight <= 0) {
        if (weight < 0 && before <= 0 && !bed.firmness[i] && before > -t.lip)
          lip.push([i, -weight * (t.lip+before)])
        return
      }
      if (before === t.firmDepth) {
        // Only the original loose skin has mass to throw. Reopening
        // a compacted print never replenishes it.
        if(bed.firmness[i]){
          bed.firmness[i]=Math.max(0,bed.firmness[i]-weight*t.pry)
          bed.clods[i]=1
        }else {
          if(!bed.skimmed[i]) volume+=area(i)*bed.relief[i]
          bed.clods[i]=0
        }
        bed.skimmed[i]=1
        bed.impression[i]=step*2
        bed.rim[i]=0
        update(bed,i)
        moved=true
        return
      }
      const depth = Math.min(t.firmDepth, before + weight*t.bite*(bed.clods[i]?t.pickBonus:1))
      bed.packed[i]=bed.clods[i]=0
      const reached = face && depth >= -face.top
      bed.depth[i] = reached ? Math.min(t.firmDepth,-face.bottom) : depth
      bed.impression[i] = step*2
      bed.rim[i] = bed.firmness[i] = 0
      volume += ((reached ? -face.top : depth) - before) * area(i)
      update(bed,i,reached ? -bed.depth[i] : undefined)
      bed.active.add(i)
    }
    moved = true
  })
  if (moved) for (const [i, height] of lip) {
    if (power) bed.rim[i] = Math.max(bed.rim[i], height)
    else {
      const spoil = Math.min(volume, height*area(i))
      volume -= spoil
      bed.depth[i] -= spoil/area(i)
      bed.active.add(i)
    }
    update(bed,i)
  }
  if (moved && power) patch(at,radius,radius,(i,p) => {
    if (bed.firmness[i] === 0) return
    const dist = Math.abs(Math.hypot(p.x-at.x,p.z-at.z)-ramRadius)
    bed.impression[i] = Math.min(bed.impression[i],dist)
  })
  return { moved, volume }
}

export const loose = Math.tan(t.looseAngle*Math.PI/180)
const firm = Math.tan(t.firmAngle*Math.PI/180)
const neighbours = [-stride, stride, -1, 1, -stride-1, -stride+1, stride-1, stride+1]

// One local relaxation pass per fixed tick. Transfer volume, not equal
// heights. A settled pair stays out of the queue until a neighbour moves.
export function slump(bed: Bed, blocked: (p: Point) => boolean) {
  const next = new Set<number>()
  const excluded = new Map<number, boolean>()
  function fixed(i: number) {
    if (!excluded.has(i)) excluded.set(i, blocked(cells[i]))
    return excluded.get(i)
  }
  for (const i of bed.active) {
    if (fixed(i)) continue
    for (const offset of neighbours) {
      const j = i+offset
      if (!cells[j] || Math.abs(cells[j].x-cells[i].x) > step*1.1) continue
      const diff = bed.heights[i]-bed.heights[j]
      const hi = diff > 0 ? i : j, lo = hi === i ? j : i
      const diagonal = Math.abs(offset) !== 1 && Math.abs(offset) !== stride
      const limit = (loose + (firm-loose)*bed.firmness[hi]) * step * (diagonal ? Math.SQRT2 : 1)
      const excess = Math.abs(diff)-limit
      if (excess <= t.slumpEpsilon || bed.depth[hi] >= t.firmDepth || fixed(j)) continue
      const a = area(hi), b = area(lo)
      const amount = Math.min((t.firmDepth-bed.depth[hi])*a, excess/(1/a+1/b))
      bed.depth[hi] = Math.min(t.firmDepth, bed.depth[hi]+amount/a)
      bed.depth[lo] -= amount/b
      bed.packed[lo]=0
      bed.impression[lo] = step*2
      bed.firmness[lo] = bed.rim[lo] = 0
      update(bed,hi)
      update(bed,lo)
      next.add(hi)
      next.add(lo)
    }
  }
  bed.active = next
}
