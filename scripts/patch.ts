import { stems, canPull } from '../src/rules/clearing.ts'
// A short paving trial. Fixed, imprecise aims, no search over placements.
// The three metres are worked in the rules from seed 42 like the rest of the road.
import { apply, advance, type Road, type Order } from '../src/rules/road.ts'
import { cells, type Point } from '../src/rules/bed.ts'
import { cols } from '../src/rules/joints.ts'
import { cut, dimensions, width } from '../src/rules/polygon.ts'
import { fit, pavedLength } from '../src/rules/paving.ts'
import { tuning as t } from '../src/tuning.ts'

// Count connected bare areas cut off from the unfinished far end.
function holes(r:Road){
  const rows=Math.ceil(4/t.sandPitch), seen=r.joints.grid.slice(0,cols*rows)
  const result=[]
  for(let k=0;k<seen.length;k++) if(!seen[k]){
    const q=[k]
    seen[k]=1
    let x=0,z=0,open=false
    for(const i of q){
      x+=i%cols
      z+=Math.floor(i/cols)
      if(i>=seen.length-cols) open=true
      for(const j of [i-cols,i+cols,i-1,i+1]){
        if(seen[j]!==0 || Math.abs(j%cols-i%cols)>1) continue
        q.push(j)
        seen[j]=1
      }
    }
    if(!open) result.push({pixels:q,x:(x/q.length+0.5)*t.sandPitch-t.width/2,z:(z/q.length+0.5)*t.sandPitch,area:q.length*t.sandPitch**2})
  }
  return result.sort((a,b)=>b.area-a.area)
}

export function trial(r:Road){
  let time=0,offered=0,split=0,quarried=0
  const refused:Record<string,number>={}
  const wait=(ms:number)=>{time+=ms;advance(r,ms)}
  function doIt(order:Order,ms=300){
    if(!apply(r,order)) throw Error(JSON.stringify(order))
    wait(ms)
  }
  let feet={x:0,z:0}
  function go(p:Point){
    const d=Math.hypot(p.x-feet.x,p.z-feet.z)
    wait(Math.ceil(1000*d/t.speed))
    feet={x:p.x,z:p.z}
  }
  // Only the untimed clearing has changed since round 17.
  function tidy(a:Point){
    const from={x:a.x,z:a.z}
    const point={x:Math.sign(a.x||1)*4.8,z:a.z}
    while(r.brush.some(b=>Math.abs(b.x)<=t.width/2+0.4)){
      const b=r.brush.find(b=>Math.abs(b.x)<=t.width/2+0.4)!
      if(r.armful.length) doIt({tool:'hands',target:'discard',from,point})
      doIt({tool:'hands',target:'gather',point:b})
      doIt({tool:'hands',target:'discard',from:{x:Math.sign(b.x||1)*1.2,z:b.z},point:{x:Math.sign(b.x||1)*4,z:b.z}})
    }
    if(r.armful.length) doIt({tool:'hands',target:'discard',from,point})
  }
  for(const [id,a] of r.plants.entries()) if(a.z<4.5){
    while(a.cuts) {
      const point=stems(a)[0]
      const from={x:point.x+(point.x-a.x)*3,z:point.z+(point.z-a.z)*3-0.3}
      doIt({tool:'billhook',point,from,timeMs:time},t.hookMs)
    }
    tidy(a)
    if(a.stump){
      for(const dx of [-0.25,0.25]) for(const dz of [-0.17,0.17]) for(let j=0;j<2&&!canPull(r,a);j++){
        const point={x:a.x+dx,z:a.z+dz}
        doIt({tool:'spade',point,from:{x:point.x-Math.sign(a.x),z:point.z},timeMs:time},t.strokeMs)
      }
      doIt({tool:'hands',target:'pull',id})
      tidy(a)
    }
  }
  function dig(point:Point){
    const from={x:point.x-Math.sign(point.x)*1.3,z:point.z}
    apply(r,{tool:'spade',point,from,timeMs:time})
    wait(t.strokeMs)
  }
  // Face out toward each shoulder. Come back once for visible high patches.
  for(const side of [-1,1]) for(let i=0;i<7;i++) for(const d of [0.32,1.03,1.74,2.23]){
    const point={x:side*d,z:0.13+0.447*i+0.042*Math.sin(d*11+i)}
    dig(point)
    dig(point)
  }
  wait(1400)
  const missed=cells.filter((p,i)=>p.z<3.04 && r.bed.depth[i]<t.firmDepth-0.13)
  for(const p of missed.filter((_,i)=>i%8===0)){
    dig(p)
    dig(p)
  }
  wait(1400)
  for(let i=0;i<4;i++) for(let j=0;j<7;j++){
    const point={x:-2.23+0.74*j,z:0.29+0.82*i+0.065*Math.sin(i+4*j)}
    apply(r,{tool:'rammer',point,timeMs:time,holdMs:(r.green+0.09)*t.meterMs})
    wait(900)
  }
  wait(1000)
  const start=time
  const b=r.boulders[0]
  const load=(facing={x:0,z:1})=>{
    go(r.block)
    doIt({tool:'hands',target:'load'})
    while(r.block.load!==null) doIt({tool:'hammer',timeMs:time,facing},t.hammerMs)
    wait(620)
  }
  function lift(s:{id:number}&Point){
    go(s)
    doIt({tool:'hands',target:'loose',id:s.id})
  }
  function next(){
    let s=r.loose.find(s=>r.slabs.has(s.id) && width(r.slabs.get(s.id)!.vertices)>0.32)
    if(!s){
      go({x:b.x+1.7,z:b.z})
      for(let i=0;i<t.chipsPerStone;i++) doIt({tool:'pick',first:b.first,timeMs:time,point:{x:b.x+1.2,z:b.z,y:0.85}},t.pickMs)
      quarried++
      wait(900)
      lift(r.loose.at(-1)!)
      load()
      s=r.loose.find(s=>r.slabs.has(s.id) && width(r.slabs.get(s.id)!.vertices)>0.32)!
    }
    lift(s)
  }
  function lay(point:Point,angle:number){
    go(point)
    const preview=fit(r,point,angle)
    offered++
    const ok=apply(r,{tool:'hands',target:'pave',point,angle})
    if(!ok){
      const key=preview.reason!
      refused[key]=(refused[key]??0)+1
    }
    wait(850)
    return ok
  }
  const retry=()=>{
    go({x:3.6,z:-1.9})
    doIt({tool:'hands',target:'drop',point:feet})
  }
  for(let row=0;row<5;row++){
    let x=-2.14+(row%2)*0.19
    for(let col=0;col<9 && x<2.34;col++){
      if(r.held===null) next()
      const k=row*9+col
      const z=0.267+row*0.55+0.053*Math.sin(19*k)
      const a=(k%3)*Math.PI/2+(k%5-2)*t.turn
      if(lay({x,z},a) || lay({x:x+0.035,z:z+0.105},a+4*t.turn)){
        const last=r.paving.at(-1)!
        x=Math.max(...last.vertices.map(p=>p.x))+0.232
      }else x+=0.54
    }
  }
  if(r.held!==null) retry()
  const before=holes(r)
  const bare=()=>r.joints.grid.slice(0,Math.round(3/t.sandPitch)*cols).filter(n=>!n).length*t.sandPitch**2
  const initial=bare(),whole=r.paving.length,firstTime=time
  let inserted=0
  const used=new Set<number>()
  for(const p of before.slice(0,20)){
    // Use a leftover first. Set failed pieces aside instead of offering
    // the same stone at every hole.
    const spare=r.loose.filter(s=>r.slabs.has(s.id) && !used.has(s.id))
      .sort((a,b)=>Math.max(a.width,a.length)-Math.max(b.width,b.length))[0]
    if(spare) lift(spare)
    else next()
    // Halve a piece across its long direction, then turn it and cut again.
    for(let i=0;i<4;i++){
      const v=r.slabs.get(r.held!)!.vertices
      const d=dimensions(v)
      if(Math.max(d.length,d.width)<Math.min(0.36,Math.sqrt(p.area))) break
      const facing=d.length>d.width?{x:0,z:1}:{x:1,z:0}
      if(!cut(v,facing)) break
      load(facing)
      split++
      lift(r.loose.at(-1)!)
    }
    used.add(r.held!)
    if(!lay(p,0) && !lay(p,Math.PI/2) && !lay(p,Math.PI/4)) retry()
    else inserted++
  }
  const after=holes(r)
  const closed=before.filter(h=>h.pixels.every(i=>r.joints.grid[i])).length
  const summary={initial,remaining:bare(),whole,firstSeconds:(firstTime-start)/1000,inserted,closed,offered,refused,quarried,split,laid:r.paving.length,before:before.length,holes:after.length,
    largest:after.slice(0,2).map(({x,z,area})=>({x,z,area})),metres:pavedLength(r),seconds:(time-start)/1000}
  return summary
}
