import { tuning as t } from '../tuning.ts'
import { contains, distance, type Laid } from './polygon.ts'
import {planned} from './line.ts'
import { type Point } from './bed.ts'
import type { Road } from './road.ts'

const pitch=t.sandPitch,half=t.walkX
export const cols=Math.round(half*2/pitch), rows=Math.round((t.length+t.walkPast-t.walkStart)/pitch)
const radius=Math.ceil(t.packLimit/(2*pitch))
const col=(x:number)=>Math.floor((x+half)/pitch)
const row=(z:number)=>Math.floor((z-t.walkStart)/pitch)
export type Run={x:number,z:number,length:number,packing:boolean}
export function joints(){
  return {grid:new Uint8Array(cols*rows),runs:new Map<number,Run[]>(),complete:new Set<number>(),revision:0}
}
export function pixel(p:Point){
  return Math.min(rows-1,row(p.z))*cols+Math.min(cols-1,col(p.x))
}
export function sandAt(r:Road,p:Point){
  return Math.abs(p.x)<=half && p.z>=t.walkStart && p.z<=t.length+t.walkPast && r.joints.grid[pixel(p)]>=2
}

// The polygons decide fit exactly. Only joint widths and the length
// reading are sampled. In a narrow channel no 12 cm disc can roll.
// Dilate stone by a disc, then roll that disc back over open ground.
// Odd limits need a half-cell centre. Reflect the same offsets on
// the return pass so that even and odd channels close symmetrically.
const disk=(limit:number)=>{
  const n=Math.round(limit/pitch)
  return Array.from({length:n+1},(_,i)=>{
    const dz=i-Math.floor(n/2), y=i-n/2
    const span=Math.sqrt((n/2)**2-y*y+(n%2)*0.25)
    return {dz,left:Math.floor(span-(n%2)/2),right:Math.floor(span+(n%2)/2)}
  })
}
const sand=disk(t.sandLimit), pack=disk(t.packLimit)
function spans(poly:Laid,z:number){
  let lo=Infinity,hi=-Infinity
  const v=poly.vertices
  for(let k=0;k<v.length;k++){
    const a=v[k],b=v[(k+1)%v.length]
    if((a.z>z)===(b.z>z)) continue
    const x=a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z)
    lo=Math.min(lo,x)
    hi=Math.max(hi,x)
  }
  return [Math.max(0,Math.ceil((lo+half)/pitch-0.5)),Math.min(cols,Math.ceil((hi+half)/pitch-0.5))]
}

const reach=t.slabMax+t.packLimit,limit=t.packLimit*Math.SQRT2
function mask(r:Road,p:Point,skip?:Laid){
  const first=Math.max(0,row(p.z-reach)),last=Math.min(rows-1,row(p.z+reach))
  const start=first-2*radius,end=last+2*radius
  const left=col(p.x-reach)-2*radius,right=col(p.x+reach)+2*radius
  const width=right-left+1
  const local=r.paving.filter(s=>s!==skip&&Math.abs(s.z-p.z)<2*reach+t.packLimit && Math.abs(s.x-p.x)<2*reach+t.packLimit)
  const near=local.map(s=>{
    const xs=s.vertices.map(p=>p.x),zs=s.vertices.map(p=>p.z)
    return {s,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)}
  })
  const solid=new Uint8Array((end-start+1)*width)
  const outside=new Uint8Array(solid.length)
  // Inside a single convex stretch the entire padded rectangle is road.
  const interior=r.line.stretches.some(s=>[left,right].every(i=>[start,end].every(j=>
    contains(s.poly,{x:(i+.5)*pitch-half,z:t.walkStart+(j+.5)*pitch}))))
  const point={x:0,z:0}
  for(let j=start;j<=end;j++){
    const base=(j-start)*width
    point.z=t.walkStart+(j+0.5)*pitch
    if(!interior)for(let i=left;i<=right;i++){
      point.x=(i+0.5)*pitch-half
      if(!planned(r,point)) outside[base+i-left]=solid[base+i-left]=1
    }
    for(const {s,z0,z1} of near){
      if(point.z<z0||point.z>=z1)continue
      const [lo,hi]=spans(s,point.z)
      const a=Math.max(lo,left),b=Math.min(hi,right+1)
      if(a<b)solid.fill(1,base+a-left,base+b-left)
    }
  }
  // Two closing passes separate sand, packing and reachable open earth.
  function openings(disc:typeof sand){
    const blocked=new Uint8Array(solid.length),open=new Uint8Array(solid.length)
    function expand(source:Uint8Array,out:Uint8Array,value:number){
      // Accumulate interval endpoints instead of filling overlapping
      // ranges once for each row of the disc.
      const delta=new Int16Array(out.length+1)
      for(let j=start;j<=end;j++){
        const base=(j-start)*width
        for(let i=0;i<width;){
          if(source[base+i]!==value){i++;continue}
          const left=i
          while(i<width && source[base+i]===value) i++
          for(const d of disc){
            const dz=value?d.dz:-d.dz
            if(j+dz<start || j+dz>end) continue
            const offset=base+dz*width
            delta[offset+Math.max(0,left-(value?d.left:d.right))]++
            delta[offset+Math.min(width,i+(value?d.right:d.left))]--
          }
        }
      }
      let count=0
      for(let k=0;k<out.length;k++)if((count+=delta[k])>0)out[k]=1
    }
    expand(solid,blocked,1)
    expand(blocked,open,0)
    return open
  }
  const gaps=openings(sand), open=openings(pack)
  const from=Math.max(0,left+2*radius),to=Math.min(cols,right-2*radius+1)
  const witness=interior&&near.every(({s,x0,x1,z0,z1})=>
    Math.max(s.x-x0,x1-s.x,s.z-z0,z1-s.z)+t.packLimit+pitch<reach)
  return {first,last,start,width,left,near,solid,outside,gaps,open,from,to,witness}
}

// A steady aim lets us sample the neighbours ahead of the lift. Keep
// just one disposable mask. The order itself still does all writes.
const prepared=new WeakMap<Road,{slab:Laid,revision:number,data:ReturnType<typeof mask>}>()
export function prepareLift(r:Road,id:number){
  const slab=r.paving.find(s=>s.id===id)
  if(slab)prepared.set(r,{slab,revision:r.joints.revision,data:mask(r,slab,slab)})
}
export function rebuild(r:Road,p:Point){
  const {grid,runs,revision}=r.joints
  const cached=prepared.get(r)
  prepared.delete(r)
  const {first,last,start,width,left,near,solid,outside,gaps,open,from,to,witness}=
    cached?.slab===p && cached.revision===revision && !r.paving.includes(cached.slab)?cached.data:mask(r,p)
  for(let j=first;j<=last;j++){
    const base=(j-start)*width-left,z=t.walkStart+j*pitch
    const line:Run[]=[]
    const candidates=near.filter(a=>z>=a.z0-limit&&z<=a.z1+limit&&Math.abs(a.s.z-z)<reach)
    for(const old of runs.get(j)??[]){
      const x0=from*pitch-half,x1=to*pitch-half,end=old.x+old.length
      if(old.x<x0-1e-7)line.push({...old,length:Math.min(end,x0)-old.x})
      if(end>x1+1e-7)line.push({...old,x:Math.max(old.x,x1),length:end-Math.max(old.x,x1)})
    }
    let close=-Infinity
    const span=Math.floor(t.packLimit/pitch)
    for(let i=from;i<to;i++){
      // A solid pixel in this row inside the planned strip is a
      // witness for the proximity test, including half-cell rounding.
      const probe=base+i+span
      if(witness && solid[probe])close=i+2*span
      if(witness && i===from)for(let w=probe-1;w>=base+i-span;w--){
        if(solid[w]){close=Math.max(close,w-base+span);break}
      }
      const k=base+i,x=i*pitch-half,packing=!!gaps[k]
      // The rolling disc above sets the gap limit. This proximity guard
      // excludes unworked corners without clipping a diagonal joint.
      const filled=!solid[k] && !open[k] && (i<=close||candidates.some(({s,x0,x1})=>x>=x0-limit&&x<=x1+limit&&Math.abs(s.x-x)<reach &&
        distance(s.vertices,{x,z})<=t.packLimit*Math.SQRT2))
      grid[j*cols+i]=outside[k]?0:solid[k]?1:filled?(packing?3:2):0
      if(!filled)continue
      const lastRun=line.at(-1)
      if(lastRun && lastRun.packing===packing && Math.abs(lastRun.x+lastRun.length-x)<1e-7) lastRun.length+=pitch
      else line.push({x,z,length:pitch,packing})
    }
    if(line.length)runs.set(j,line)
    else runs.delete(j)
  }
  r.joints.revision++
  progress(r,p,first,last,from,to)
}

// The line fixes the sample addresses. Cache them on demand, up to the
// first open pixel. A pole move replaces the stretches array.
const sections=new WeakMap<Road['line']['stretches'],{samples:number[],next:number}[]>()
// Sample each full-width section between the two mitres, so neither
// the inside nor the outside of a bend is counted twice.
function progress(r:Road,p?:Point,first=0,last=rows-1,from=0,to=cols){
  const {complete,grid}=r.joints,l=r.line
  let cache=sections.get(l.stretches)
  if(!cache)sections.set(l.stretches,cache=[])
  let n=0,length=0
  for(const s of l.stretches){
    const count=Math.ceil(s.length/pitch-1e-7),[a,b,c,d]=s.poly
    for(let k=0;k<count;k++,n++){
      const f=(k+0.5)/count
      const x=a.x+(d.x-a.x)*f,z=a.z+(d.z-a.z)*f
      const dx=b.x+(c.x-b.x)*f-x,dz=b.z+(c.z-b.z)*f-z
      if(p && (row(Math.max(z,z+dz))<first || row(Math.min(z,z+dz))>last ||
          col(Math.max(x,x+dx))<from || col(Math.min(x,x+dx))>=to)){
        if(complete.has(n))length+=s.length/count
        continue
      }
      if(!p||Math.hypot(x+dx/2-p.x,z+dz/2-p.z)<t.width){
        let full=true
        const steps=Math.ceil(Math.hypot(dx,dz)/pitch*2)
        const section=cache[n]??={samples:[],next:0}
        const addresses=section.samples
        for(let j=0;j<addresses.length;j++){
          const i=addresses[j]
          if(i>=0&&!grid[i]){full=false;break}
        }
        while(full&&section.next<steps){
          const j=section.next++
          const u=(j+.5)/steps,q={x:x+u*dx,z:z+u*dz}
          const index=pixel(q)
          // A boundary sample can round out past the furrow.
          q.x=(col(q.x)+.5)*pitch-half
          q.z=(row(q.z)+.5)*pitch+t.walkStart
          const inside=planned(r,q)
          const address=inside?index:-1
          if(address!==addresses.at(-1))addresses.push(address)
          if(inside&&!grid[index]){full=false;break}
        }
        if(full)complete.add(n)
        else complete.delete(n)
      }
      if(complete.has(n))length+=s.length/count
    }
  }
  l.paved=complete.size===n?l.length:length
}

export function settleFee(r:Road,changed=false){
  const l=r.line
  if(changed){
    r.joints.complete.clear()
    if(r.paving.length)r.joints.grid.fill(0)
    r.joints.runs.clear()
    r.joints.revision++
    for(const slab of r.paving)rebuild(r,slab)
    progress(r)
  }
  if(!l.closed||l.phase!=='work')return
  l.coins=Math.max(l.coins,Math.floor(t.fee*l.paved/l.length+1e-8))
  if(l.paved===l.length) l.phase='cart'
}
