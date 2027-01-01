import {tuning as t} from '../src/tuning.ts'
import {woody,bush,stems} from '../src/rules/clearing.ts'

// The control check used to be able to walk straight through the woods.
// Find free approaches on a coarse grid. Only key presses move the player.
export function route(state,x,z,reach){
  const obstacles=state.boulders.map(p=>({...p,r:t.boulderRadius}))
  for(const a of state.obstacles){
    if(a.stump)obstacles.push({...a,r:t.stumpRadius})
    if(!a.cuts)continue
    if(woody(a))obstacles.push({...a,r:t.shrubRadius})
    if(bush(a))for(const s of stems(a))obstacles.push({...s,r:t.bushStemRadius})
  }
  const step=.25
  const safe=(x,z)=>Math.abs(x)<t.walkX-.1 && z>-3.65 && z<43 &&
    !obstacles.some(a=>Math.abs(x-a.x)<2 && Math.abs(z-a.z)<2 &&
      Math.hypot(x-a.x,z-a.z)<a.r+t.playerRadius+.08)
  const queue=[{x:state.x,z:state.z,i:0,j:0}],seen=new Set([0])
  const distance=p=>Math.hypot(p.x-x,p.z-z)
  let best=queue[0]
  for(const p of queue){
    if(distance(p)<distance(best))best=p
    if(distance(best)<=reach)break
    for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const i=p.i+dx,j=p.j+dz,k=i+512*j
      if(seen.has(k))continue
      seen.add(k)
      const a=state.x+i*step,b=state.z+j*step
      if(safe(a,b))queue.push({x:a,z:b,i,j,prev:p})
    }
  }
  const path=[]
  for(let p=best;p.prev;p=p.prev){
    const q=path.at(-1)
    if(!q||q.x!==p.prev.x&&q.z!==p.prev.z)path.push(p)
  }
  return path.reverse()
}
