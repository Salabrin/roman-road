import { tuning as t } from '../tuning.ts'
import type { Road } from './road.ts'
import { step, type Point } from './bed.ts'
import { outsideRocks } from './supply.ts'
import { soilIndex, ground, columns, points } from './soil.ts'

// Bilinear contact keeps the eye off the sample staircase. Bare loose
// stones remain passable, but their soil caps support the player's feet.
export function heightAt(r:Road,p:Point) {
  const x=Math.floor(p.x/step), z=Math.floor(p.z/step)
  const u=p.x/step-x, v=p.z/step-z
  const i=soilIndex({x:x*step,z:z*step})
  const h=(j:number)=>r.soil.depth[j] ? r.soil.base[j]+r.soil.depth[j] : ground(r,points[j])
  return (1-v)*((1-u)*h(i)+u*h(i+1))+v*((1-u)*h(i+columns)+u*h(i+columns+1))
}

const rise=t.climbRun*Math.tan(t.climbAngle*Math.PI/180)
function project(r:Road,p:Point,x:number,z:number) {
  const q={x:Math.max(-t.walkX,Math.min(t.walkX,p.x+x)),
    z:Math.max(t.walkStart,Math.min(t.length+t.walkPast,p.z+z))}
  outsideRocks(q,r.boulders)
  return q
}

function blocked(r:Road,p:Point,h:number,x:number,z:number) {
  const ahead=(run:number)=>heightAt(r,{x:p.x+run*x,z:p.z+run*z})-h
  // Test a short ledge and a sustained grade separately. Looking over a
  // metre must not stop us on flat ground before we even reach the toe.
  const lip=ahead(t.playerRadius)
  return lip>t.stepRise || (lip>0.035 && ahead(t.climbRun)>rise)
}

// If a fresh deposit encloses the feet, allow escape. Check for a
// walkable route beyond the bank, not just room to shuffle in the hole.
function hasExit(r:Road,p:Point) {
  const queue=[p], seen=new Set([soilIndex(p)])
  for (const a of queue) {
    const h=heightAt(r,a)
    for(let i=0;i<8;i++) {
      const x=Math.cos(i*Math.PI/4), z=Math.sin(i*Math.PI/4)
      if(blocked(r,a,h,x,z)) continue
      const q=project(r,a,x*t.playerRadius,z*t.playerRadius)
      if(Math.hypot(q.x-p.x,q.z-p.z)>t.climbRun) return true
      const index=soilIndex(q)
      if(!seen.has(index)) {
        seen.add(index)
        queue.push(q)
      }
    }
  }
  return false
}

export function walkStep(r:Road,p:Point,dx:number,dz:number) {
  const n=Math.ceil(Math.hypot(dx,dz)/step)
  for(let i=0;i<n;i++){
    const q=project(r,p,dx/n,dz/n)
    const d=Math.hypot(q.x-p.x,q.z-p.z)
    if(!d) break
    const h=heightAt(r,p)
    if(heightAt(r,q)>h && blocked(r,p,h,(q.x-p.x)/d,(q.z-p.z)/d) && hasExit(r,p)) break
    p.x=q.x
    p.z=q.z
  }
}
