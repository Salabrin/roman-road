import { tuning as t } from '../tuning.ts'
import { distance, type Laid } from './polygon.ts'
import { inside, type Point } from './bed.ts'
import type { Road } from './road.ts'

const pitch=t.sandPitch,half=t.width/2
export const cols=Math.round(t.width/pitch), rows=Math.round(t.length/pitch)
const radius=Math.ceil(t.packLimit/(2*pitch))
const col=(x:number)=>Math.floor((x+half)/pitch)
const row=(z:number)=>Math.floor(z/pitch)
export type Run={x:number,z:number,length:number,packing:boolean}
export function joints(){
  return {grid:new Uint8Array(cols*rows),runs:new Map<number,Run[]>(),complete:new Set<number>(),revision:0}
}
export function sandAt(r:Road,p:Point){
  return inside(p) && r.joints.grid[Math.min(rows-1,row(p.z))*cols+Math.min(cols-1,col(p.x))]>=2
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

export function rebuild(r:Road,p:Point){
  const {grid,runs,complete}=r.joints
  const reach=t.slabMax+t.packLimit
  const first=Math.max(0,row(p.z-reach)),last=Math.min(rows-1,row(p.z+reach))
  const start=Math.max(0,first-2*radius),end=Math.min(rows-1,last+2*radius)
  const local=r.paving.filter(s=>Math.abs(s.z-p.z)<2*reach+t.packLimit)
  const solid=new Uint8Array((end-start+1)*cols)
  for(const s of local){
    const zs=s.vertices.map(a=>a.z)
    for(let j=Math.max(start,row(Math.min(...zs)));j<=Math.min(end,row(Math.max(...zs)));j++){
      const [lo,hi]=spans(s,(j+0.5)*pitch)
      if(lo<hi) solid.fill(1,(j-start)*cols+lo,(j-start)*cols+hi)
    }
  }
  // Two closing passes separate sand, packing and reachable open earth.
  function openings(disc:typeof sand){
    const radius=(disc.length-1)/2
    const blocked=new Uint8Array(solid.length),open=new Uint8Array(solid.length)
    function expand(source:Uint8Array,out:Uint8Array,value:number){
      for(let j=start;j<=end;j++){
        const base=(j-start)*cols
        for(let i=0;i<cols;){
          if(source[base+i]!==value){i++;continue}
          const left=i
          while(i<cols && source[base+i]===value) i++
          for(const d of disc){
            const dz=value?d.dz:-d.dz
            if(j+dz<start || j+dz>end) continue
            const offset=base+dz*cols
            out.fill(1,offset+Math.max(0,left-(value?d.left:d.right)),offset+Math.min(cols,i+(value?d.right:d.left)))
          }
        }
      }
    }
    expand(solid,blocked,1)
    for(let j=start;j<=end;j++){
      const b=(j-start)*cols
      if(j<Math.ceil(radius) || j>=rows-Math.floor(radius)) blocked.fill(1,b,b+cols)
      blocked.fill(1,b,b+Math.ceil(radius))
      blocked.fill(1,b+cols-Math.floor(radius),b+cols)
    }
    expand(blocked,open,0)
    return open
  }
  const gaps=openings(sand), open=openings(pack)
  for(let j=first;j<=last;j++){
    const b=(j-start)*cols,line:Run[]=[]
    let full=true
    for(let i=0;i<cols;i++){
      const stone=solid[b+i]
      const filled=!stone && !open[b+i] && (j>=radius && j<rows-radius || i>=radius && i<cols-radius ||
        local.some(s=>distance(s.vertices,{x:i<radius?-half:half,z:j<radius?0:t.length})<=t.packLimit))
      const packing=!!gaps[b+i]
      grid[j*cols+i]=stone?1:filled?(packing?3:2):0
      if(!filled && !stone) full=false
      if(!filled) continue
      const x=i*pitch-half
      const lastRun=line.at(-1)
      if(lastRun && lastRun.packing===packing && Math.abs(lastRun.x+lastRun.length-x)<1e-7) lastRun.length+=pitch
      else line.push({x,z:j*pitch,length:pitch,packing})
    }
    if(line.length) runs.set(j,line)
    else runs.delete(j)
    if(full) complete.add(j)
    else complete.delete(j)
  }
  r.joints.revision++
}
