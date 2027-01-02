import {offerLoad} from '../src/rules/masonry.ts'
import {advance,apply,type Road,type Order} from '../src/rules/road.ts'
import {canPull,stems,armfulAt,woody} from '../src/rules/clearing.ts'
import {pixel} from '../src/rules/joints.ts'
import {planned} from '../src/rules/line.ts'
import {patch,type Point} from '../src/rules/bed.ts'
import {fit} from '../src/rules/paving.ts'
import {cover} from '../src/rules/soil.ts'
import {at,cut,edges as sides,mag,sub,overlap,range} from '../src/rules/polygon.ts'
import {tuning as t} from '../src/tuning.ts'

export const shortEnd=6.85
export const bend={x:.32,z:3.17}
export type Step=Order|number
export function player(r:Road,trace:(name:string)=>void=()=>{}){
  const tape:Step[]=[]
  let timeMs=0,refused=0,offers=0,edges=0,edgeMisses=0
  const causes:Record<string,number>={}
  function wait(ms:number){
    timeMs+=ms
    tape.push(ms)
    advance(r,ms)
  }
  function doIt(order:Order,ms=0){
    if(!apply(r,order))throw Error(JSON.stringify(order))
    tape.push(order)
    if(ms)wait(ms)
  }
  doIt({tool:'hands',target:'accept'})
  doIt({tool:'hands',target:'poles'})
  for(const point of [{x:0,z:0},bend,{x:0,z:shortEnd}])doIt({tool:'hands',target:'plant',point})
  doIt({tool:'hands',target:'leave',point:{x:-4,z:-1}})
  const side=(p:Point)=>p.x<.17?-1:1
  const discard=(p:Point)=>doIt({tool:'hands',target:'discard',from:p,point:{x:side(p)*6,z:p.z}})
  for(const a of r.plants){
    if(a.z>shortEnd+1)continue
    let blows=0
    while(a.cuts){
      if(++blows>50)throw Error('Uncut '+JSON.stringify(a))
      // Cut up the woody plants so every piece can go out in hand.
      const point=woody(a)?stems(a)[0]:{x:a.x,z:a.z,y:.13},from={x:a.x-side(a),z:a.z}
      doIt({tool:'billhook',point,from,aimed:r.plants.indexOf(a),timeMs},t.hookMs)
      while(r.brush.some(b=>Math.abs(b.x)<3)){
        const b=r.brush.find(b=>Math.abs(b.x)<3)!
        const aim={x:b.x,z:b.z}
        if(!armfulAt(r,aim).length)throw Error('Trunk needs dragging')
        while(armfulAt(r,aim).length)doIt({tool:'hands',target:'gather',point:aim},t.gatherMs)
        discard({x:side(point)*2.4,z:point.z})
      }
    }
  }
  trace('clear')
  const take=(id:number)=>doIt({tool:'hands',target:'loose',id})
  function dig(point:Point){
    const from={x:point.x-side(point)*1.4,z:point.z}
    doIt({tool:'spade',timeMs,point,from},t.strokeMs)
    for(const a of r.plants)if(a.stump&&canPull(r,a)){
      doIt({tool:'hands',target:'pull',id:r.plants.indexOf(a)})
      discard({x:-2.4,z:a.z})
    }
    for(const s of [...r.loose])if(Math.abs(s.x)<3){
      take(s.id)
      doIt({tool:'hands',target:'drop',point:{x:-6,z:s.z}})
    }
  }
  for(let i=0;i<19;i++)for(const sign of [-1,1])for(let j=0;j<4;j++)
    for(let k=0;k<2;k++)dig({x:.16+sign*(.27+.63*j),z:i*.38})
  wait(1500)
  trace('dig')
  function gaps(ram:boolean){
    const result:Point[]=[]
    patch({x:0,z:3.4},3,4,(i,p)=>{
      if(planned(r,p)&&(ram?r.bed.firmness[i]<1:r.bed.depth[i]<t.firmDepth||cover(r,p)>.01))result.push(p)
    })
    return result
  }
  for(let k=0;k<150;k++){
    const p=gaps(false)[0]
    if(!p)break
    if(k===149)throw Error('Could not finish excavation '+JSON.stringify([p,r.impact,r.brush.filter(b=>Math.abs(b.x)<3),r.plants.filter(a=>a.stump)]))
    dig(p)
  }
  wait(1500)
  for(let i=0;i<200;i++){
    const point=gaps(true)[0]
    if(!point)break
    doIt({tool:'rammer',timeMs,holdMs:(r.green+.1)*t.meterMs,point},t.meterMs+t.fastBeatMs)
  }
  trace('ram')
  const pieces:number[]=[]
  function split(facing={x:1,z:0}){
    const next=r.block.next
    // Free the timber between finishing cuts. Keep the offer order
    // unchanged, including chips still waiting in the supply queue.
    const blocked=offerLoad(r,facing)?.blockers??[]
    if(blocked.length){
      const id=r.held!
      doIt({tool:'hands',target:'drop',point:{x:5,z:0}})
      for(const obstacle of blocked){
        take(obstacle)
        doIt({tool:'hands',target:'drop',point:{x:6+obstacle%6,z:-2}})
      }
      take(id)
    }
    doIt({tool:'hands',target:'load',facing})
    while(r.block.load!==null)doIt({tool:'hammer',timeMs,facing},t.hammerMs)
    for(let k=next;k<r.block.next;k++)pieces.push(k)
  }
  function supply(){
    if(!pieces.length){
      const b=r.boulders[0],id=b.nextStone
      for(let k=0;k<t.chipsPerStone;k++)doIt({tool:'pick',timeMs,first:b.first},t.pickMs)
      take(id)
      split()
    }
    const id=pieces.shift()!
    take(id)
    return id
  }
  function offer(point:Point,angle=0,measure=false){
    const trial=fit(r,point,angle)
    if(measure){
      const edge=Math.abs(point.x-.15)>1.8||point.z<.4||point.z>shortEnd-.4
      offers++
      if(edge)edges++
      if(trial.reason){
        refused++
        if(edge)edgeMisses++
        causes[trial.reason]=(causes[trial.reason]??0)+1
      }
    }
    if(trial.reason)return false
    doIt({tool:'hands',target:'pave',point,angle})
    return true
  }
  for(let j=0;j<10;j++)for(let i=0;i<7;i++){
    const z=.34+j*.685,x=bend.x*Math.min(z/bend.z,(shortEnd-z)/(shortEnd-bend.z))
    if(r.held===null)supply()
    offer({x:x+(i-3)*.685,z},j<5?-.1:.09,true)
  }
  trace('casual '+JSON.stringify({offers,refused,causes,edges,edgeMisses,paved:r.line.paved}))
  // A finishing pass tries loose pieces in the largest remaining holes,
  // then cuts along the long dimension until a chip fits.
  for(let k=0;k<240&&r.line.phase==='work';k++){
    const p=largestHole(r)
    if(!p)throw Error('No open pixel '+r.line.paved)
    const id=r.held??supply()
    const v=r.slabs.get(id)!.vertices
    let placed=false
    const near=r.paving.filter(a=>mag(sub(a,p))<1)
    for(let i=0;i<18&&!placed;i++){
      const angle=i*t.turn*2,poly=at(v,p,angle)
      if(!near.some(a=>overlap(poly,a.vertices))) placed=offer(p,angle)
    }
    if(placed)continue
    const facing=sides(v).flatMap(e=>[e.dir,e.inward])
      .sort((a,b)=>range(v,b).size-range(v,a).size).find(n=>cut(v,n))
    if(facing){
      split(facing)
      continue
    }
    doIt({tool:'hands',target:'drop',point:{x:-8-Math.floor(k/20)*.4,z:k%20}})
  }
  if(r.line.phase!=='cart')throw Error('No cart at '+r.line.paved)
  wait(4000)
  return {tape,offers,refused,edges,edgeMisses,causes}
}

function largestHole(r:Road){
  const pitch=.02,w=300,h=366
  const a=new Float32Array(w*h)
  let best=0,index=0
  const point=(i:number)=>({x:(i%w)*pitch-2.895,z:Math.floor(i/w)*pitch-.195})
  for(let i=w;i<a.length-w;i++){
    const p=point(i)
    if(r.joints.grid[pixel(p)]||!planned(r,p))continue
    a[i]=Math.min(a[i-1]+1,a[i-w]+1,a[i-w-1]+1.414,a[i-w+1]+1.414)
  }
  for(let i=a.length-w-1;i>=w;i--){
    if(!a[i])continue
    a[i]=Math.min(a[i],a[i+1]+1,a[i+w]+1,a[i+w+1]+1.414,a[i+w-1]+1.414)
    if(a[i]>best){index=i;best=a[i]}
  }
  return best?point(index):undefined
}
