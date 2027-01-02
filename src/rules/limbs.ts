import {tuning as t} from '../tuning.ts'
import type {Point} from './bed.ts'
import type {Plant} from './clearing.ts'

export type Tip=Point & {y:number}
export type Stem={a:Tip,b:Tip,radius:number,leaf:number,seed:number,original?:{a:Tip,b:Tip,leaf:number}}
export type Limb={wood:Stem[],trunk?:boolean,nick?:number}
export const woody=(p:Plant)=>p.size===t.plants[2].size
export const bush=(p:Plant)=>p.size===t.plants[1].size
export const grass=(p:Plant)=>!woody(p)&&!bush(p)
export function along(s:Stem,y:number):Tip{
  const f=(y-s.a.y)/(s.b.y-s.a.y)
  return {x:s.a.x+(s.b.x-s.a.x)*f,y,z:s.a.z+(s.b.z-s.a.z)*f}
}
export function grow(p:Plant,seed:number){
  // Independent of the terrain stream. All coordinates are local metres.
  let state=(seed^Math.imul(Math.round(p.x*1000),72341)^Math.imul(Math.round(p.z*1000),9239))>>>0
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const count=(a:number,b:number)=>a+Math.floor(rand()*(1+b-a))
  const point=(angle:number,r:number,y:number)=>({x:r*Math.cos(angle),z:r*Math.sin(angle),y})
  const stem=(a:Tip,b:Tip,radius:number,leaf=0):Stem=>({a,b,radius,leaf,seed:rand()})
  const tree=woody(p),tuft=grass(p)
  const n=tuft?54:tree?count(t.branchMin,t.branchMax):count(t.roseMin,t.roseMax)
  const base={x:0,y:0,z:0},fork=point(rand()*6,.045,t.forkHeight)
  const angle=rand()*6.28,limbs:Limb[]=[]
  if(tuft)limbs.push({wood:[]})
  for(let i=0;i<n;i++){
    const a=angle+Math.PI*2*(i+rand()*.6)/n
    if(tuft){
      const spread=Math.sqrt(rand())
      const tip=point(a,t.sheafRadius*spread,t.sheafHeight*(1-.32*spread**3-.13*rand()))
      const knee=point(a+.15,.105*spread,tip.y*.58)
      limbs[0].wood.push(stem(point(a,.042*spread,0),knee,.012),stem(knee,tip,.009))
    }else{
      const radius=tree?t.lentiskRadius:t.roseRadius,height=tree?t.lentiskHeight:t.roseHeight
      const r=radius*(.43+.15*rand()),h=height*(.58+rand()*.1)
      const joint=point(a,r,h)
      const wood=[stem(tree?fork:base,joint,tree?(i%3?.054:.033):.016)]
      for(let k=0;k<(tree?5:3);k++){
        const top=point(a+(k-1)*.32-.18*rand(),radius*(k===0?.88:.39+.42*rand()),
          height*(k===1?.89+.05*rand():.71+.19*rand()))
        wood.push(stem(joint,top,tree?.019:.008,tree?.145:.063))
      }
      limbs.push({wood})
    }
  }
  if(tree)limbs.push({wood:[stem(base,fork,.12)],trunk:true})
  p.limbs=limbs
  p.cuts=limbs.length
  return limbs
}
export function standing(a:Plant){
  return a.cuts?a.limbs??grow(a,t.seed):[]
}
export function stems(a:Plant){
  const limbs=standing(a)
  return limbs.flatMap((l,i)=>{
    if(l.trunk&&limbs.length>1)return []
    const s=l.wood[0],y=Math.min(s.b.y-.001,l.trunk?.2:woody(a)?.46:.13)
    const p=along(s,y)
    return [{x:a.x+p.x,z:a.z+p.z,y,bit:i+1}]
  })
}

// Walk around the woody sections that remain, including the trunk.
export function obstacles(a:Plant){
  if(a.stump)return [{x:a.x,z:a.z,radius:t.stumpRadius}]
  if(grass(a))return []
  return standing(a).flatMap(l=>l.wood.flatMap(s=>{
    const n=Math.max(1,Math.ceil(Math.hypot(s.b.x-s.a.x,s.b.z-s.a.z)/.14))
    return Array.from({length:n+1},(_,i)=>{
      const q=along(s,s.a.y+(s.b.y-s.a.y)*i/n)
      return {x:a.x+q.x,z:a.z+q.z,radius:s.radius+.025}
    })
  }))
}
