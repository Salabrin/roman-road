import {planned} from './line.ts'
import { tuning as t } from '../tuning.ts'
import { area, cells, patch, rockFace, step, stride, update, type Point } from './bed.ts'
import { clearCover, cover, soilIndex } from './soil.ts'
import type { Road } from './road.ts'

const adjacent = [-stride-1,-stride,-stride+1,-1,1,stride-1,stride,stride+1]

// Flood the unfinished samples, including diagonal connections. Crossing
// the search circle disqualifies a component instead of cutting it short.
export function finishPatches(road: Road, at: Point, ram: boolean, blocked: (p:Point)=>boolean, puffs?: Point[]) {
  const {bed}=road
  const radius=t.cleanupReach
  const unfinished=(i:number)=>ram ? bed.firmness[i]<1 :
    bed.depth[i]<t.firmDepth || cover(road,cells[i])>0
  const pending=new Set<number>()
  patch(at,radius,radius,(i,p)=>{
    if ((p.x-at.x)**2+(p.z-at.z)**2<=radius**2 && planned(road,p) && unfinished(i)) pending.add(i)
  })
  let volume=0, count=0
  const rocks=road.buried.filter(s=>Math.abs(s.z-at.z)<radius+t.stoneLength)
  for(const seed of pending){
    const group=[seed]
    pending.delete(seed)
    let left=cells[seed].x,right=left,first=cells[seed].z,last=first
    let enclosed=true
    for(const i of group){
      const {x,z}=cells[i]
      left=Math.min(left,x)
      right=Math.max(right,x)
      first=Math.min(first,z)
      last=Math.max(last,z)
      if(Math.max(right-left,last-first)+step>t.cleanupWidth) enclosed=false
      for(const offset of adjacent){
        const j=i+offset
        if(!cells[j] || !planned(road,cells[j]) || Math.abs(cells[j].x-x)>step*1.1) {
          // A trench wall bounds a small soil remnant just like finished floor.
          if(ram) enclosed=false
          continue
        }
        if(pending.delete(j)) group.push(j)
        else if(enclosed && unfinished(j) && !group.includes(j)) enclosed=false
      }
    }
    if(!enclosed || group.some(i=>(ram && bed.depth[i]<t.firmDepth) || blocked(cells[i]) || rocks.some(s=>rockFace(s,cells[i])) ||
       (ram && cover(road,cells[i])>0))) continue
    for(const i of group){
      const p=cells[i]
      if(ram) {
        bed.firmness[i]=1
      } else {
        const dirt=cover(road,p)
        volume+=dirt*step**2+(t.firmDepth-bed.depth[i])*area(i)
        if(dirt) clearCover(road,soilIndex(p))
        if(bed.depth[i]<t.firmDepth) {
          bed.depth[i]=t.firmDepth
          bed.packed[i]=bed.clods[i]=0
          bed.firmness[i]=0
          bed.impression[i]=step*2
          bed.active.add(i)
        }
      }
      bed.rim[i]=0
      update(bed,i)
    }
    count++
    puffs?.push({x:(left+right)/2,z:(first+last)/2})
  }
  return {volume,count}
}
