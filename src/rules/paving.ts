import { tuning as t } from '../tuning.ts'
import { inside, patch, update, step, stride, cells, type Point } from './bed.ts'
import { cover, clearCover, soilIndex, squeeze } from './soil.ts'
import type { Road } from './road.ts'
import type { Loose } from './stones.ts'
import { areaOf, clip, width, at, box, contains, distance, dot, edges, overlap, unit, rough, shift, sub, turn, type Laid } from './polygon.ts'
import { sandAt, rows } from './joints.ts'
import { blockCorners } from './masonry.ts'

const eps=1e-8
const borders=edges(at(box(t.width,t.length),{x:0,z:t.length/2},0))

// Project the three half-axes of the tumbling box onto the road. Test
// both the rectangle normals and the normals of the projected edges.
export function footprint(s: Loose) {
  const { x, y, z, w } = s.rotation
  const axes = [
    [(0.5 - y*y - z*z) * s.width, (x*z - w*y) * s.width],
    [(x*y - w*z) * s.height, (y*z + w*x) * s.height],
    [(x*z + w*y) * s.length, (0.5 - x*x - y*y) * s.length],
  ]
  const normals = [[1, 0], [0, 1], ...axes.map(([a,b]) => [-b,a])].map(([a,b]) =>
    ({ a, b, r: axes.reduce((r, [u,v]) => r + Math.abs(a*u + b*v), 0) }))
  return (p: Point, rx = 0, rz = 0) => normals.every(({ a,b,r }) =>
    Math.abs((p.x - s.x)*a + (p.z - s.z)*b) <= r + rx*Math.abs(a) + rz*Math.abs(b))
}

export const pavedAt=(r:Road,p:Point)=>r.paving.find(s=>
  Math.abs(s.z-p.z)<t.slabMax && Math.abs(s.x-p.x)<t.slabMax && contains(s.vertices,p))

export function under(v:Point[],visit:(i:number,p:Point)=>void){
  const xs=v.map(p=>p.x),zs=v.map(p=>p.z)
  const x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
  patch({x,z},Math.max(...xs)-x,Math.max(...zs)-z,(i,p)=>{
    if(contains(v,p)) visit(i,p)
  })
}

function refusal(r:Road,v:Point[],neighbours:Laid[],blockers:Point[]){
  if(v.some(p=>!(Math.abs(p.x)<=t.width/2+eps && p.z>=-eps && p.z<=t.length+eps))) return 'edge'
  if(neighbours.some(s=>overlap(v,s.vertices))) return 'overlap'
  if(!r.block.carried && overlap(v,blockCorners(r))) return 'block'
  if(r.plants.some(a=>a.cuts && Math.abs(a.z-v[0].z)<2 && distance(v,a)<=a.size*t.rootRadius)) return 'plant'
  if(r.loose.some(s=>Math.abs(s.z-v[0].z)<2 && overlap(v,projectLoose(s,r.slabs.get(s.id)?.vertices))) ||
    r.buried.some(s=>Math.abs(s.z-v[0].z)<2 && overlap(v,at(box(t.stoneWidth,t.stoneLength),s,0)))) return 'stone'
  const {ready,total,high,shallow}=readiness(r,v,blockers)
  if(!total || high || ready<total*t.readyShare) return shallow?'shallow':'loose'
}

// Project both caps and take their convex hull. A corner cut away by
// the hammer must leave room for a neighbour, even while the slab tips.
function projectLoose(s:Loose,outline=box(s.width,s.length)){
  const {x,y,z,w}=s.rotation
  const points=[-s.height/2,s.height/2].flatMap(h=>outline.map(p=>({
    x:s.x+(1-2*y*y-2*z*z)*p.x+2*(x*y-w*z)*h+2*(x*z+w*y)*p.z,
    z:s.z+2*(x*z-w*y)*p.x+2*(y*z+w*x)*h+(1-2*x*x-2*y*y)*p.z
  }))).sort((a,b)=>a.x-b.x||a.z-b.z)
  function chain(v:Point[]){
    const side:Point[]=[]
    for(const p of v){
      while(side.length>=2){
        const a=side.at(-2)!,b=side.at(-1)!
        if(dot(turn(sub(b,a)),sub(p,b))>1e-12) break
        side.pop()
      }
      side.push(p)
    }
    side.pop()
    return side
  }
  return [...chain(points),...chain(points.reverse())]
}

// A corner can touch several faces. Try the outward half-planes of
// each neighbour and keep the largest convex remnant that clears all
// of them. Area and minimum width only decrease with further cuts.
function trim(vertices:Point[],neighbours:Laid[]){
  const minimum=areaOf(vertices)*t.trimShare
  let best:Point[]|undefined, kept=0
  function viable(v:Point[]){
    return v.length>=3 && areaOf(v)+eps>=Math.max(minimum,kept) && width(v)+eps>=t.cutMin
  }
  let v=vertices
  for(const f of borders){
    if(!vertices.some(p=>dot(sub(p,f.a),f.inward)<-eps)) continue
    v=clip(v,f.a,f.inward,t.joint)
    if(!viable(v)) return
  }
  const touching=neighbours.filter(s=>overlap(vertices,s.vertices))
  function visit(v:Point[],index:number){
    if(index===touching.length){
      const area=areaOf(v)
      if(area>kept){best=v;kept=area}
      return
    }
    const poly=touching[index].vertices
    if(!overlap(v,poly)){
      visit(v,index+1)
      return
    }
    for(const f of edges(poly)){
      const next=clip(v,f.a,{x:-f.inward.x,z:-f.inward.z},t.joint)
      if(viable(next)) visit(next,index+1)
    }
  }
  visit(v,0)
  return best
}

// Align two directed edges, then slide along their common tangent.
// Test each candidate against every neighbour before offering it.
export function fit(r:Road,aim:Point,angle=0){
  const id=r.held
  const piece=id===null?undefined:r.slabs.get(id)
  const outline=piece?.vertices??rough(r.seed,id??0)
  const neighbours=r.paving.filter(s=>Math.hypot(s.x-aim.x,s.z-aim.z)<2*t.slabMax+t.slide)
  function check(p:Point,a:number,vertices=at(outline,p,a),waste:Point[]=[]){
    const blockers:Point[]=[]
    const reason=!piece?'rough':!inside(aim)?'edge':refusal(r,vertices,neighbours,blockers)
    return {x:p.x,z:p.z,angle:a,vertices,blockers,reason,waste}
  }
  const raw=check(aim,angle)
  if(!piece || !inside(aim) || !Number.isFinite(angle)) return raw
  const faces=[...borders,...neighbours.flatMap(s=>edges(s.vertices).map(({a,b})=>{
    const dir=unit(sub(a,b))
    return {a:b,b:a,dir,inward:turn(dir)}
  }))]
  const choices:{p:Point,angle:number,score:number,dir:Point,lo:number,hi:number}[]=[]
  for(const e of edges(raw.vertices)) for(const f of faces){
    const delta=Math.atan2(dot(turn(e.dir),f.dir),dot(e.dir,f.dir))
    if(Math.abs(delta)>t.slideTurn+eps) continue
    const [a,b]=at([sub(e.a,aim),sub(e.b,aim)],aim,delta)
    const offset=t.joint-dot(sub(a,f.a),f.inward)
    if(Math.abs(offset)>t.slide) continue
    const lo=dot(sub(f.a,b),f.dir),hi=dot(sub(f.b,a),f.dir)
    if(lo>0 || hi<0) continue
    const centre=shift(aim,f.inward,offset)
    const score=Math.abs(offset)+Math.abs(delta)*0.09
    const travel=Math.sqrt(t.slide**2-offset**2)
    choices.push({p:centre,angle:angle+delta,score,dir:f.dir,lo:Math.max(lo,-travel),hi:Math.min(hi,travel)})
  }
  choices.sort((a,b)=>a.score-b.score)
  for(const c of choices){
    const snapped=check(c.p,c.angle)
    if(!snapped.reason){
      // Take up slack along this joint too when a second side is close.
      for(let d=t.sandPitch;d<=t.sandLimit;d+=t.sandPitch){
        for(const step of [-d,d]){
          if(step<c.lo || step>c.hi) continue
          const v=at(outline,shift(c.p,c.dir,step),c.angle)
          if(v.every(inside) && !neighbours.some(s=>overlap(v,s.vertices))) continue
          const gap=Math.sign(step)*Math.max(0,d-t.joint)
          const corner=check(shift(c.p,c.dir,gap),c.angle)
          return corner.reason?snapped:corner
        }
      }
      return snapped
    }
    // A second face may obstruct a direct approach to a corner. Keep
    // the first edge flush and find the closest clear point along it.
    if(snapped.reason!=='overlap' && snapped.reason!=='edge') continue
    for(let d=t.sandPitch;d<=t.slide+eps;d+=t.sandPitch){
      for(const shiftBy of [-d,d]){
        if(shiftBy<c.lo || shiftBy>c.hi) continue
        const moved=check(shift(c.p,c.dir,shiftBy),c.angle)
        if(!moved.reason) return moved
      }
    }
  }
  if(raw.reason!=='overlap' && raw.reason!=='edge') return raw
  const remnant=trim(raw.vertices,neighbours)
  if(!remnant) return raw
  const waste=raw.vertices.filter(p=>!contains(remnant,p))
  return check(aim,angle,remnant,waste)
}

export function readiness(road: Road, vertices:Point[], blockers:Point[] = []) {
  let total=0, high=false, shallow=false, peak=0
  const unready=new Set<number>(), tall:number[]=[], low=new Set<number>()
  under(vertices,(i,q)=>{
    total++
    const dirt=cover(road,q), gap=t.firmDepth-road.bed.depth[i]
    const h=Math.max(Math.abs(gap+dirt),Math.abs(road.bed.heights[i]+t.firmDepth+dirt))
    peak=Math.max(peak,h)
    if (h>t.bumpLimit+eps) {
      tall.push(i)
    }
    if (Math.abs(gap)>eps || dirt>t.thinFilm+eps) low.add(i)
    if (low.has(i) || road.bed.firmness[i]<1 || h>t.bumpLimit+eps) unready.add(i)
  })
  // Small rises are compressed even when taller than the ordinary
  // eight-centimetre ceiling. Count every tall sample, including islands.
  high=peak>t.pressLimit+eps || tall.length>total*t.pressShare+eps
  if(!high) for(const i of tall) unready.delete(i)
  const remaining:number[]=[]
  for (const seed of unready) {
    const group=[seed]
    unready.delete(seed)
    let left=cells[seed].x,right=left,first=cells[seed].z,last=first
    for (const i of group) {
      const {x,z}=cells[i]
      left=Math.min(left,x)
      right=Math.max(right,x)
      first=Math.min(first,z)
      last=Math.max(last,z)
      for(let row=-1;row<=1;row++) for(let col=-1;col<=1;col++){
        const j=i+row*stride+col
        if(unready.delete(j)) group.push(j)
      }
    }
    if(Math.max(right-left,last-first)+step>t.spotWidth+eps) remaining.push(...group)
  }
  const ready=total-remaining.length
  if(!high) tall.length=0
  const rejected=ready<total*t.readyShare ? new Set([...tall,...remaining]) : tall
  for (const i of rejected) {
    blockers.push(cells[i])
    if(low.has(i)) shallow=true
  }
  return {ready,total,high,shallow}
}

export function pressFlat(road: Road, vertices:Point[]) {
  const bed = road.bed
  let displaced=0
  under(vertices,(i,q) => {
    displaced+=cover(road,q)
    clearCover(road,soilIndex(q))
    bed.depth[i] = t.firmDepth
    bed.firmness[i] = 1
    bed.rim[i] = 0
    update(bed,i)
  })
  if(displaced) squeeze(road,vertices,displaced)
}

export function covered(road: Road, {vertices}:Laid) {
  let dirty = false
  under(vertices,(_,q) => { if (cover(road,q)) dirty = true })
  return dirty
}

export const pavedLength=(r:Road)=>r.joints.complete.size*t.sandPitch
export const finished=(r:Road)=>r.joints.complete.size===rows

export function walkingSpeed(road: Road, feet: Point, speed: number, elapsedMs: number) {
  const stone = pavedAt(road, feet)
  if(road.block.carried) return t.speed*t.blockSpeed
  const target = (stone ? !covered(road,stone) : sandAt(road,feet) && !cover(road,feet)) ? t.speed * (1+t.pavingBoost) : t.speed
  const delta = t.speed*t.pavingBoost*elapsedMs/t.speedEaseMs
  return speed + Math.max(-delta, Math.min(delta, target-speed))
}
