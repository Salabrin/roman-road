import { tuning as t } from '../tuning.ts'
import { inside, rows, sample, step, wedge, digRadius } from './bed.ts'
import type { Point } from './bed.ts'
import type { Loose } from './stones.ts'
import type { Road } from './road.ts'
import { rockScale } from './supply.ts'
import { distance } from './polygon.ts'
import { sandAt } from './joints.ts'
import { footprint, pavedAt } from './paving.ts'

// Same sample pitch as the bed. This layer owns only material deposited
// from above. Removing it never reverses the work underneath.
export const extent = t.width/2+t.verge
export const columns = 1+Math.round(2*extent/step)
export const apronRows = Math.round(t.apron/step)
export const soilRows = t.along+2*apronRows
const count = columns*(soilRows+1)
const clamp = (x:number, end:number) => Math.max(0,Math.min(end,x))
export const soilIndex = (p:Point) => clamp(Math.round(p.z/step)+apronRows,soilRows)*columns +
  clamp(Math.round((p.x+extent)/step),columns-1)
export const points = Array.from({length:count},(_,i)=>({
  x: (i%columns-(columns-1)/2)*step, z: (Math.floor(i/columns)-apronRows)*step
}))
export const cover = (r:Road,p:Point) => r.soil.depth[soilIndex(p)]
export type Flight = Point & { volume:number, age:number, duration:number }

export function soil() {
  return {
    churn:new Uint8Array(count), packed:new Float32Array(count), depth:new Float64Array(count), base:new Float64Array(count),
    active:new Set<number>(), revisions:new Uint32Array(soilRows/rows),
    supports:new Map<number,{id:number,under:number}>(),
    flights:[] as Flight[], landed:0,
  }
}

function visit(p:Point,radius:number,fn:(i:number,q:Point)=>void) {
  const a = soilIndex({x:p.x-radius,z:p.z-radius})
  const b = soilIndex({x:p.x+radius,z:p.z+radius})
  for(let row=a-a%columns;row<=b;row+=columns)
    for(let x=a%columns;x<=b%columns;x++) fn(row+x,points[row+x])
}

function touch(r:Road,i:number) {
  const row = Math.floor(i/columns)
  for(let id=Math.max(0,Math.floor((row-2)/rows));id<=Math.min(r.soil.revisions.length-1,Math.floor((row+2)/rows));id++)
    r.soil.revisions[id]++
}

export function clearCover(r:Road,i:number) {
  if (!r.soil.depth[i]) return
  r.soil.churn[i]=r.soil.packed[i]=r.soil.depth[i]=0
  r.soil.supports.delete(i)
  r.soil.active.add(i)
  touch(r,i)
}

function stops(r:Road,p:Point) {
  // Same visible buildings as the stone colliders. No clipping at
  // the edge of the playable area or the end of the bed.
  const x=Math.abs(p.x)
  if ((x>=5.4 && x<=9 && Math.abs(p.z-2.6)<=2) ||
      (x>=2.25 && x<=5.15 && Math.abs(p.z-t.length-3)<=1.5) ||
      (x>=3.4 && x<=7 && Math.abs(p.z-t.length-4)<=2)) return true
  return r.plants.some(a=>a.cuts && Math.abs(a.z-p.z)<1 &&
    (a.x-p.x)**2+(a.z-p.z)**2 <= (a.size*t.rootRadius)**2) ||
    r.boulders.some(b=>(b.x-p.x)**2+(b.z-p.z)**2 <= (t.boulderRadius*rockScale(b))**2)
}

export function launch(r:Road,from:Point,p:Point,volume:number,velocity?:Point) {
  const angle = Math.atan2(p.x-from.x,p.z-from.z)
  const dx = Math.sin(angle), dz = Math.cos(angle)
  for(let k=0;k<t.throwCount;k++){
    // Symmetric offsets keep the centre of mass on the aim line.
    const distance = t.throwRange+(k&1 ? 1:-1)*t.throwSpread
    const side = (k&2 ? 1:-1)*t.throwSpread
    const x = distance*dx + side*dz + (velocity?.x ?? 0)*t.throwCarry
    const z = distance*dz - side*dx + (velocity?.z ?? 0)*t.throwCarry
    const steps = Math.ceil(Math.hypot(x,z)/step)
    let last = p
    // Stop at the near face, including when a throw would clear the far side.
    for(let j=1;j<=steps;j++){
      const q = {x:p.x+x*j/steps,z:p.z+z*j/steps}
      if (stops(r,q)) break
      last = q
    }
    r.soil.flights.push({x:last.x,z:last.z,volume:volume/t.throwCount,
      age:t.digContactMs-t.castMs,duration:t.throwMs})
  }
}

export function ground(r:Road,p:Point) {
  if (!inside(p)) return 0
  const slab=pavedAt(r,p)
  if (slab || sandAt(r,p)) return -t.firmDepth+t.bedRise+(slab?.rise??0)
  return r.bed.heights[sample(p)]
}

function stoneTop(a:Loose) {
  const {x,y,z,w}=a.rotation
  return a.y + Math.abs(x*y+w*z)*a.width + Math.abs(0.5-x*x-z*z)*a.height +
    Math.abs(y*z-w*x)*a.length
}

// Record where a loose stone splits a column. The lower part continues
// supporting the stone. Its cap must not push it up through the deposit.
function foundation(r:Road,i:number) {
  const q = points[i], s = r.soil
  if (stops(r,q)) return Infinity
  let h = ground(r,q)+s.depth[i]
  const base = h
  let id
  for (const a of r.loose) if (Math.abs(q.z-a.z)<0.6 && Math.abs(q.x-a.x)<0.6 && footprint(a)(q)) {
    const top = stoneTop(a)
    if (top>h) { h=top; id=a.id }
  }
  if (id!==undefined && h>base && !s.supports.has(i)) {
    s.supports.set(i,{id,under:s.depth[i]})
    return h-s.depth[i]
  }
  return s.depth[i] ? s.base[i] : h
}

// A settling or rolling stone can move out from below a deposit. Drop
// the soil at the same horizontal position and restart just that slope.
export function refreshCaps(r:Road) {
  const s=r.soil
  for(const [i,cap] of s.supports) {
    const q=points[i]
    const stone=r.loose.find(a=>a.id===cap.id)
    const held=stone && s.depth[i]>cap.under && footprint(stone)(q)
    const base=held ? stoneTop(stone)-cap.under : ground(r,q)
    if (!held) s.supports.delete(i)
    if (s.depth[i] && Math.abs(s.base[i]-base)>t.slumpEpsilon) {
      s.base[i]=base
      s.active.add(i)
      touch(r,i)
    }
  }
}

function deposit(r:Road,f:Flight) {
  const s = r.soil
  const portion: [number,number,number][]=[]
  let sum=0
  const center=cover(r,f)
  const radius=t.landingRadius+t.landingSpread*center
  visit(f,radius,(i,q)=>{
    // As the load fans out, favour low spots under a rounded cap.
    // Otherwise a succession of perfectly aimed casts forms a cone.
    const d2=(q.x-f.x)**2+(q.z-f.z)**2
    const hollow=Math.max(0,center-t.crestFall*d2-s.depth[i])
    const w=Math.max(0,1-d2/radius**2)**2*(1+hollow/t.crestDepth)
    if (!w) return
    const base = foundation(r,i)
    if (!Number.isFinite(base)) return
    portion.push([i,w,base])
    sum+=w
  })
  if (!sum) throw Error('No ground for landing')
  for(const [i,w,base] of portion) {
    s.base[i]=base
    s.churn[i]=s.packed[i]=0
    s.depth[i]+=f.volume*w/(sum*step**2)
    s.active.add(i)
    touch(r,i)
  }
  s.landed+=f.volume
}

const neighbours = [-1,1,-columns,columns,-columns-1,-columns+1,columns-1,columns+1]
const drop = step*Math.tan(t.spoilAngle*Math.PI/180)

// Newly exposed neighbours must wake the toe of an already resting bank.
export function wakeBank(r:Road,p:Point) {
  if(!r.soil.landed) return
  const i=soilIndex(p)
  if(neighbours.some(n=>r.soil.depth[i+n])) r.soil.active.add(i)
}

// Same angle-of-repose relaxation as the bed. The mobile layer can
// flow over a step, but a move never consumes its solid foundation.
export function settle(r:Road) {
  const s=r.soil
  for (let k=s.flights.length-1;k>=0;k--) {
    const f = s.flights[k]
    f.age+=t.stepMs
    if (f.age>=f.duration) {
      // Land the load once at its centroid. Offsets only describe
      // individual clods in flight. Separate intercepted paths keep
      // their own impacts when a physical obstacle divides the load.
      const first=k+1-t.throwCount
      const group=s.flights.splice(first,t.throwCount)
      if(group.every(a=>Math.hypot(a.x-f.x,a.z-f.z)<=3*t.throwSpread)){
        const x=group.reduce((v,a)=>v+a.x,0)/group.length
        const z=group.reduce((v,a)=>v+a.z,0)/group.length
        deposit(r,{...f,x,z,volume:f.volume*group.length})
      } else for(const a of group) deposit(r,a)
      k=first
    }
  }
  if (!s.active.size) return
  const dirty = new Set<number>()
  for(let pass=0;pass<t.settlePasses && s.active.size;pass++) relax(r,dirty)
  for(const id of dirty) r.physics.soilChanged(id-apronRows/rows)
}

function relax(r:Road,dirty:Set<number>) {
  const s=r.soil,next=new Set<number>()
  for(const i of s.active) {
    dirty.add(Math.min(s.revisions.length-1,Math.floor(i/columns/rows)))
    for (const offset of neighbours) {
      const j=i+offset
      if (!points[j] || Math.abs(points[i].x-points[j].x)>step*1.1 || !(s.depth[i] || s.depth[j])) continue
      const a = s.depth[i] ? s.base[i] : foundation(r,i)
      const b = s.depth[j] ? s.base[j] : foundation(r,j)
      if (!Number.isFinite(a+b)) continue
      const diff = a+s.depth[i]-b-s.depth[j]
      const high = diff>0 ? i:j, low = high===i ? j:i
      const excess = Math.abs(diff)-drop*(Math.abs(offset)>1 && Math.abs(offset)!==columns ? Math.SQRT2:1)
      if (excess<=t.slumpEpsilon || s.depth[high]<=0) continue
      const amount = Math.min(s.depth[high]-(s.supports.get(high)?.under??0),excess*0.72)
      if (amount<=0) continue
      s.depth[high]-=amount
      s.base[low]=low===i?a:b
      s.depth[low]+=amount
      next.add(high)
      next.add(low)
      touch(r,high)
      touch(r,low)
    }
  }
  s.active=next

}

export function buriedLoose(r:Road,id:number) {
  const a=r.loose.find(s=>s.id===id)
  if (!a || a.z< -t.apron || a.z>t.length+t.apron || Math.abs(a.x)>extent) return false
  const covers = footprint(a)
  let visible=false
  visit(a,0.55,(i,q)=>{
    const cap=r.soil.supports.get(i)
    if (covers(q) && (cap?.id!==id || r.soil.depth[i]<=cap.under)) visible=true
  })
  return !visible
}

// Only this upper layer can be skimmed outside the road.
export function pressDirt(r:Road,p:Point,radius:number,power:number,blocked:(q:Point)=>boolean){
  visit(p,radius,(i,q)=>{
    const s=r.soil
    if(!s.depth[i] || Math.hypot(p.x-q.x,p.z-q.z)>radius || blocked(q)) return
    const old=s.packed[i]
    s.churn[i]=power?0:1
    s.packed[i]=power ? Math.min(1,old+power/t.blows) : 0
    const base=s.supports.get(i)?.under??0
    if(s.depth[i]>base) s.depth[i]=base+(s.depth[i]-base)*(1-s.packed[i]*t.dirtPress)/(1-old*t.dirtPress)
    touch(r,i)
    r.physics.soilChanged(Math.floor(i/columns/rows)-apronRows/rows)
  })
}
export function skim(r:Road,p:Point,from:Point,seed:number,blocked:(q:Point)=>boolean) {
  const bite = wedge(p,from,seed)
  const s = r.soil
  let volume=0
  visit(p,digRadius,(i,q)=>{
    if (!s.depth[i] || blocked(q)) return
    const weight = bite(q)
    if (weight<=0) return
    const available=s.depth[i]-(s.supports.get(i)?.under ?? 0)
    if (available<=0) return
    const amount = Math.min(available,weight*t.spoilBite)
    s.depth[i]-=amount
    if(!s.depth[i]) s.churn[i]=s.packed[i]=0
    if (s.supports.get(i)?.under===s.depth[i]) {
      s.supports.delete(i)
      s.base[i]=ground(r,q)
    }
    s.active.add(i)
    volume+=amount*step**2
    touch(r,i)
  })
  return volume
}

// Push the film into a narrow apron around the slab. Share it by column
// area and leave it free to slump or spill onto adjacent paving.
export function squeeze(r:Road,vertices:Point[],amount:number) {
  const edge:number[]=[]
  visit(vertices[0],t.slabMax+step*3,(i,q)=>{
    const d=distance(vertices,q)
    if(d>1e-8 && d<step*3 && !stops(r,q)) edge.push(i)
  })
  for(const i of edge) {
    r.soil.base[i]=foundation(r,i)
    r.soil.depth[i]+=amount/edge.length
    r.soil.active.add(i)
    touch(r,i)
  }
}
