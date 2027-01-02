import {Vector3} from '@babylonjs/core/Maths/math.vector'
import type {Mesh} from '@babylonjs/core/Meshes/mesh'
import type {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {cuttingCues,type Sweep,type Plant} from '../rules/clearing.ts'
import type {Road} from '../rules/road.ts'
import {tuning as t} from '../tuning.ts'
import type {Section} from './plants.ts'
import {box,shape,taper} from './shapes.ts'

// Keep one draw per plant. Only a moving plant needs a writable buffer.
// Restore it after drawing so motion never changes the next pick.
export function cutting(material:StandardMaterial,r:Road,ground:Mesh[][]){
  const cache=new WeakMap<Mesh,{rest:Float32Array,pose:Float32Array}>()
  const moving=new Set<Mesh>()
  const jolts=new Map<number,number>()
  const shaken=new Map<Mesh,{at:number,leaves:number[]}>()
  const bits:{mesh:Mesh,at:number,p:Vector3,v:Vector3,leaf:boolean}[]=[]
  function plantMesh(a:Plant){
    return ground[r.plants.indexOf(a)].find(m=>m.metadata.sections)
  }
  function bend(mesh:Mesh,start:number,end:number,amount:number,base:number,leaf=false,span=.625,foot=0){
    let data=cache.get(mesh)
    if(!data){
      const rest=new Float32Array(mesh.getVerticesData('position')!)
      data={rest,pose:rest.slice()}
      mesh.setVerticesData('position',rest,true)
      cache.set(mesh,data)
    }
    const {rest,pose}=data,n=rest.length/2
    if(!moving.has(mesh)){
      pose.set(rest)
      moving.add(mesh)
    }
    for(let i=start;i<end;i+=3){
      const f=Math.min(1,Math.max(0,(rest[i+1]-base)/span))
      const d=leaf?amount:amount*f+foot*(1-f)
      pose[i]=pose[n+i]=rest[i]+d
      pose[i+1]=pose[n+i+1]=rest[i+1]+d*.34
      pose[i+2]=pose[n+i+2]=rest[i+2]+d*.6
    }
  }
  function scatter(p:Vector3,now:number,i:number,leaf=false){
    const mesh=leaf?shape(material,taper(i%2?'#8ca04e':'#516b32',0,.032,0,.094,.005,.064,0,5),
      taper(i%2?'#748c3f':'#456128',0,-.032,0,.005,.094,.064,0,5)):
      shape(material,box(i%2?'#efbc75':'#a87342',0,0,0,.014,.066,.022))
    if(leaf)mesh.scaling.z=.16
    mesh.name=leaf?'falling leaf':'wood chip'
    const angle=i*2.4+p.x
    const v=new Vector3(Math.cos(angle),leaf?.5:1.3+.15*(i%4),Math.sin(angle)).scale(leaf?.79:1)
    bits.push({mesh,at:now,p,v,leaf})
  }
  function impact(plan:Sweep,now:number){
    for(const h of plan.hits){
      if(h.plant.size===t.plants[0].size)continue
      const {x,y,z}=h.point
      for(let i=0;i<5;i++)scatter(new Vector3(x,y,z),now,i)
      for(const s of h.limb.wood)jolts.set(s.seed,now)
    }
    if(plan.hits.length)return
    // Select actual folded leaves along the blade, including tips above
    // the highest wood. A miss never knocks the whole plant.
    const {centre:c,angle}=plan,dx=Math.sin(angle),dz=Math.cos(angle)
    for(const a of r.plants){
      if(!a.cuts||Math.hypot(c.x-a.x,c.z-a.z)>2)continue
      const mesh=plantMesh(a)
      if(!mesh)continue
      const xyz=mesh.getVerticesData('position')!,leaves:number[]=[]
      for(const s of mesh.metadata.sections as Section[]){
        for(let i=s.leaves;i<s.stop;i+=15){
          let lo=Infinity,hi=-Infinity
          for(let j=i;j<i+15;j+=3){
            const y=xyz[j+1]*mesh.scaling.y
            lo=Math.min(lo,y);hi=Math.max(hi,y)
          }
          if(c.y<lo-.012||c.y>hi+.012)continue
          const x=xyz[i+12]+a.x-c.x,z=xyz[i+14]+a.z-c.z
          if(Math.abs(x*dz-z*dx)>t.sliceRadius+.06||Math.abs(x*dx+z*dz)>t.bladeDepth+.06)continue
          leaves.push(i)
          if(leaves.length<=4)scatter(new Vector3(c.x+x,c.y,c.z+z),now,leaves.length,true)
        }
      }
      if(leaves.length)shaken.set(mesh,{at:now,leaves})
    }
  }
  function draw(now:number,preview?:Sweep){
    if(preview)for(const {kind,plant,wood} of cuttingCues(preview)){
      const mesh=plantMesh(plant)
      if(!mesh)continue
      // A slow sway for a cut, a smaller double pulse to guide a miss,
      // and a tight vibration rooted at the base for a thick stem.
      const phase=wood[0].seed*5
      const amount=kind==='notch'?t.notchShake*Math.sin(now*.046+phase):
        kind==='guide'?t.guideStir*Math.sin(now*.01+phase)*(.65+.35*Math.cos(now*.005)):
        t.hookStir*Math.sin(now*.006+phase)
      const trunk=preview?.guide?.limb.trunk&&preview.guide.plant===plant
      const foot=trunk?t.guideStir*Math.sin(now*.01+phase)*(.65+.35*Math.cos(now*.005)):0
      const base=Math.min(...wood.map(s=>s.a.y))
      const span=Math.min(.65,Math.max(...wood.map(s=>s.b.y))-base)
      for(const s of mesh.metadata.sections as Section[])if(wood.includes(s.stem))
        bend(mesh,s.start,s.end,trunk&&kind==='guide'?0:amount,base,false,span,foot)
    }
    for(const [key,at] of jolts)if(now-at>t.hookJoltMs)jolts.delete(key)
    if(jolts.size)for(const group of ground)for(const mesh of group){
      for(const s of (mesh.metadata.sections??[]) as Section[]){
        const at=jolts.get(s.stem.seed)
        if(at===undefined)continue
        const u=(now-at)/t.hookJoltMs
        bend(mesh,s.start,s.end,.14*Math.sin(u*17)*(1-u),0)
      }
    }
    for(const [mesh,{at,leaves}] of shaken){
      const u=(now-at)/t.hookJoltMs
      if(u>=1||mesh.isDisposed()){shaken.delete(mesh);continue}
      for(const i of leaves)bend(mesh,i,i+15,.043*Math.sin(u*25+i)*(1-u),0,true)
    }
    for(const mesh of moving)mesh.updateVerticesData('position',cache.get(mesh)!.pose)
    for(let i=bits.length-1;i>=0;i--){
      const {mesh,at,p,v,leaf}=bits[i],s=(now-at)/1000
      if(s>(leaf?1:.46)){mesh.dispose();bits.splice(i,1);continue}
      mesh.position.copyFrom(p).addInPlace(v.scale(s))
      mesh.position.y=Math.max(.01,mesh.position.y-(leaf?1.6:4.9)*s*s)
      mesh.rotation.set(8*s+i,s*6,12*s)
    }
  }
  function restore(){
    for(const mesh of moving)mesh.updateVerticesData('position',cache.get(mesh)!.rest)
    moving.clear()
  }
  return {draw,restore,impact}
}
