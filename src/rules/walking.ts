import { tuning as t } from '../tuning.ts'
import type { Road } from './road.ts'
import { step, type Point } from './bed.ts'
import { bush, woody, stems } from './clearing.ts'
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
  for(const h of r.line.houses){
    const dx=q.x-h.x,dz=q.z-h.z
    const x=1.8+t.playerRadius-Math.abs(dx),z=2+t.playerRadius-Math.abs(dz)
    if(x<=0||z<=0)continue
    if(x<z)q.x+=Math.sign(dx||1)*x
    else q.z+=Math.sign(dz||1)*z
  }
  // Slide around the standing parts only. A second contact in a narrow
  // gap must not push the player back through the first obstacle.
  const contacts:(Point & {radius:number})[]=[]
  for(const a of r.plants){
    if(Math.abs(q.x-a.x)>1.2 || Math.abs(q.z-a.z)>1.2)continue
    if(a.stump)contacts.push({...a,radius:t.stumpRadius})
    else if(a.cuts && woody(a))contacts.push({...a,radius:t.shrubRadius})
    else if(a.cuts && bush(a))for(const s of stems(a))contacts.push({...s,radius:t.bushStemRadius})
  }
  for(const c of contacts){
    const dx=q.x-c.x,dz=q.z-c.z,d=Math.hypot(dx,dz),limit=c.radius+t.playerRadius
    if(d>=limit || !d || d>Math.hypot(p.x-c.x,p.z-c.z))continue
    q.x=c.x+dx*limit/d
    q.z=c.z+dz*limit/d
  }
  for(const c of contacts)if(Math.hypot(q.x-c.x,q.z-c.z)+1e-8 <
    Math.min(c.radius+t.playerRadius,Math.hypot(p.x-c.x,p.z-c.z)))return p
  return q
}

function blocked(r:Road,p:Point,h:number,x:number,z:number) {
  const ahead=(run:number)=>heightAt(r,{x:p.x+run*x,z:p.z+run*z})-h
  // Test a short ledge and a sustained grade separately. Looking over a
  // metre must not stop us on flat ground before we even reach the toe.
  const lip=ahead(t.playerRadius)
  if(lip>t.stepRise) return true
  // A legal step out of the excavation is separate from the grade
  // of the bank on the verge above it.
  const stepOut=Math.min(Math.max(0,-h),lip)
  return lip>0.035 && ahead(t.climbRun)-stepOut>rise
}

// If a fresh deposit encloses the feet, allow escape. Check for a
// walkable route beyond the bank, not just room to shuffle in the hole.
function hasExit(r:Road,p:Point) {
  // Usually there is a clear way back. Only search a pocket if no
  // straight exit exists.
  for(let i=0;i<8;i++){
    const x=Math.cos(i*Math.PI/4),z=Math.sin(i*Math.PI/4)
    let a=p
    for(let n=0;n<6;n++){
      if(blocked(r,a,heightAt(r,a),x,z)) break
      a=project(r,a,x*t.playerRadius,z*t.playerRadius)
      if(Math.hypot(a.x-p.x,a.z-p.z)>t.climbRun) return true
    }
  }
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
