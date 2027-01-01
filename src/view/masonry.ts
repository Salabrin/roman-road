import type {Run} from '../rules/joints.ts'
import { stoneMesh } from './mineral.ts'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import {stock} from '../rules/masonry.ts'
import {dot,edges,range} from '../rules/polygon.ts'
import { Matrix,Quaternion,Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Road } from '../rules/road.ts'
import { tuning as t } from '../tuning.ts'
import { block, box, shape } from './shapes.ts'

export function stoneFace(r:Road,id:number){
  const slab=r.slabs.get(id)
  const stone=slab??r.raw.get(id)!
  return block(id,stone.vertices,stone.height,!slab)
}

export function bench(r:Road,working=false){
  const w=t.blockWidth,h=t.blockHeight
  const parts=[
    box('#716b61',0,0.06,0,w,0.12,w),
    box('#918778',0,h/2,0,w-0.09,h-0.16,w-0.09),
    box('#59554f',0,h-0.13,0,w-0.05,0.04,w-0.05),
    box('#afa899',0,h-0.058,0,w,0.116,w)]
  if(!working) parts.push(
    box('#754221',0,h+0.03,-0.346,0.59,0.057,0.056,0.058),
    box('#402d22',-0.21,h+0.025,-0.346,0.21,0.063,0.064,0.058),
    box('#424754',0.22,h+0.066,-0.346,0.13,0.132,0.26),
    box('#9ca2ad',0.22,h+0.066,-0.48,0.14,0.14,0.04))
  return parts
}

function fracture(r:Road){
  const s=stock(r),n=r.block.crack!
  const points:Vector3[]=[]
  if(s.piece){
    const span=range(s.vertices,n),mid=(span.lo+span.hi)/2
    for(const {a,b} of edges(s.vertices)){
      const f=dot(a,n)-mid,g=dot(b,n)-mid
      if((f<0)!==(g<0))points.push(new Vector3(a.x+(b.x-a.x)*f/(f-g),s.height/2+.002,a.z+(b.z-a.z)*f/(f-g)))
    }
    points[1]=Vector3.Lerp(points[0],points[1],.76)
  }else{
    const v=s.vertices,top=v.indexOf(v.reduce((a,b)=>a.x<b.x?a:b))
    for(let k=-1;k<=2;k++){
      const a=v[(top+k+v.length)%v.length]
      points.push(new Vector3(a.x*1.01,s.height/2-t.bedRise,a.z*1.01))
    }
  }
  const parts:VertexData[]=[]
  for(let i=1;i<points.length;i++){
    let a=points[i-1]
    for(let j=1;j<=8;j++){
      const b=Vector3.Lerp(points[i-1],points[i],j/8)
      if(j<8){
        const offset=.013*Math.sin(j*32.5+i*8)
        if(s.piece){
          b.x+=offset*n.x
          b.z+=offset*n.z
        }else b.y+=offset
      }
      const d=b.subtract(a)
      const rot=Quaternion.FromUnitVectorsToRef(Vector3.Forward(),d.normalizeToNew(),Quaternion.Identity())
      parts.push(box('#30282a',0,0,0,.018,.014,d.length()+.006).transform(Matrix.Compose(Vector3.One(),rot,Vector3.Lerp(a,b,.5))))
      a=b
    }
  }
  return parts
}
export function workshop(material:StandardMaterial,r:Road){
  let mesh:ReturnType<typeof shape>|undefined,load:typeof mesh,key='',last=-1,feed=0
  return (working:boolean)=>{
    const b=r.block,now=performance.now()
    const next=[b.x,b.y,b.z,b.carried,b.load,b.hits,!!b.crack,working].join('/')
    if(next!==key){
      key=next
      mesh?.dispose()
      load?.dispose()
      load=undefined
      if(b.carried)return
      mesh=stoneMesh(material,...bench(r,working))
      mesh.position.set(b.x,b.y,b.z)
      mesh.metadata={kind:'block',index:0}
      mesh.isPickable=true
      if(b.load!==null){
        const s=stock(r)
        load=stoneMesh(material,block(s.id,s.vertices,s.height,!s.piece,b.hits>0),...b.crack?fracture(r):[])
        load.position.set(s.x,s.y,s.z)
        load.rotation.z=s.piece?0:-Math.PI/2
        load.metadata={kind:'block',index:0,stock:s.id}
        load.isPickable=true
        if(b.hits>last&&b.hits>0)feed=now
      }
      last=b.hits
    }
    if(load && b.hits){
      const u=Math.min(1,(now-feed)/310)
      const target=stock(r),remaining=1-u*u*(3-2*u)
      load.position.x=target.x-t.bedRise*remaining
      load.position.z=target.z+2*(b.z-target.z)*remaining
    }
  }
}

// Batch the rules' scan lines in short strips. Only newly enclosed runs rise.
export function sand(material:StandardMaterial,r:Road){
  const strips=new Map<number,ReturnType<typeof strip>>()
  let revision=-1,queued=false
  return (now:number)=>{
    // Leave the click frame to the rules and hand motion. On the next
    // frame update the sand, well before the slab finishes travelling.
    if(revision>=0 && revision!==r.joints.revision && !queued){
      queued=true
      return
    }
    if(revision!==r.joints.revision){
      queued=false
      revision=r.joints.revision
      const lines=new Map<number,Run[]>()
      for(const [row,runs] of r.joints.runs){
        const id=Math.floor(row/24)
        if(!lines.has(id))lines.set(id,[])
        lines.get(id)!.push(...runs.slice().sort((a,b)=>a.x-b.x))
      }
      for(const id of lines.keys())if(!strips.has(id))strips.set(id,strip(material))
      for(const [id,draw] of strips)draw(now,lines.get(id)??[])
    }else for(const draw of strips.values())draw(now)
  }
}
function strip(material:StandardMaterial){
  const mesh=shape(material,box('#f1d493',0,0,0,1,1,1))
  mesh.isPickable=true
  mesh.metadata={kind:'sand',index:0}
  let previous=new Set<number>(),start=0,old:Run[]=[]
  let xyz:number[]=[],rising:number[]=[],levels:number[]=[]
  const top=-t.firmDepth+t.bedRise-0.004
  return (now:number,line?:Run[])=>{
    if(line && (line.length!==old.length||line.some((a,i)=>{
      const b=old[i]
      return a.x!==b.x||a.z!==b.z||Math.abs(a.length-b.length)>1e-9||a.packing!==b.packing
    }))){
      old=line
      start=now
      const data=new VertexData(),current=new Set<number>()
      const colors:number[]=[],normals:number[]=[],indices:number[]=[]
      xyz=[]
      rising=[]
      levels=[]
      for(const {x,z,length,packing} of line){
        const key=((Math.round(z/t.sandPitch)*10000+Math.round(x/t.sandPitch))*10000+Math.round(length/t.sandPitch))*2+Number(packing)
        const i=xyz.length/3
        current.add(key)
        // Extend under the bevel so its straight edge hides the sampled joint.
        const lip=t.sandPitch
        const l=x-lip,u=x+length+lip,v=z+t.sandPitch+lip
        xyz.push(l,top,z-lip,u,top,z-lip,u,top,v,l,top,v)
        indices.push(i,i+1,i+2,i,i+2,i+3)
        for(let j=i;j<i+4;j++){
          if(!previous.has(key)) rising.push(j*3+1)
          normals.push(0,1,0)
          colors.push(0.9,0.765,0.53,1)
        }
        // Stagger little five-sided wedges in the wider runs. Keep
        // them in the same animated buffer as the sand underneath.
        const row=Math.round(z/t.sandPitch)
        if(packing && row%6===3) for(let k=Math.ceil((x-0.03)/0.069);k*0.069<x+length;k++){
          const cx=k*0.069+(row%12<6?0.03:0)+Math.sin(row*12+k)*0.006
          if(cx<x+0.012 || cx>x+length-0.012) continue
          const v=xyz.length/3
          const tone=0.48+0.14*Math.sin(k*843+row*7)
          for(let j=0;j<=6;j++){
            const a=j*Math.PI/3+Math.sin(row+k)
            const radius=j===6?0:0.029+0.006*Math.cos(k+j*7+row)+0.004*Math.sin(k*5-row)
            xyz.push(cx+radius*Math.sin(a),top+(j===6?0.005:0.001),z+radius*Math.cos(a))
            normals.push(0,1,0)
            const c=tone+(j===6?0.19:0)
            colors.push(c,c*0.96,c*0.89,1)
            if(!previous.has(key)) rising.push((v+j)*3+1)
            if(j<6) indices.push(v+6,v+(j+1)%6,v+j)
          }
        }
      }
      levels=rising.map(i=>xyz[i])
      previous=current
      mesh.setEnabled(!!xyz.length)
      if(!xyz.length) return
      Object.assign(data,{positions:xyz,indices,normals,colors})
      data.applyToMesh(mesh,true)
    }
    if(!rising.length) return
    const p=Math.min(1,(now-start)/t.fillMs)
    for(let k=0;k<rising.length;k++) xyz[rising[k]]=levels[k]-t.bedRise*(1-p)**2
    mesh.updateVerticesData('position',xyz,true)
    if(p===1) rising=[]
  }
}
