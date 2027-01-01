import { stoneMesh } from './mineral.ts'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { Matrix } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Road } from '../rules/road.ts'
import { layers, rough, roughHeight } from '../rules/polygon.ts'
import { tuning as t } from '../tuning.ts'
import { block, box, shape } from './shapes.ts'

export function stoneFace(r:Road,id:number){
  const slab=r.slabs.get(id)
  return slab?block(id,slab.vertices,slab.height):block(id,rough(r.seed,id),roughHeight(r.seed,id),true)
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
  const {load:id,hits}=r.block
  if(id!==null){
    const slab=r.slabs.get(id)
    if(!slab && hits){
      let y=h
      for(const s of layers(r.seed,id).slice(hits-1).reverse()){
        parts.push(block(id,s.vertices,s.height).transform(Matrix.Translation(0,y+s.height/2,0)))
        y+=s.height+0.006
      }
      const level=y-0.003
      for(let j=-3;j<=3;j++) parts.push(box('#352e2b',j*0.064,level,Math.sin(j*5)*0.019,0.082,0.008,0.017))
    }else parts.push(stoneFace(r,id).transform(Matrix.Translation(0,h+(slab?.height??roughHeight(r.seed,id))/2,0)))
  }
  return parts
}

export function workshop(material:StandardMaterial,r:Road){
  let mesh:ReturnType<typeof shape>|undefined,key=''
  return (working:boolean)=>{
    const b=r.block
    const next=[b.x,b.y,b.z,b.carried,b.load,b.hits,working].join('/')
    if(next===key) return
    key=next
    mesh?.dispose()
    if(b.carried) return
    mesh=stoneMesh(material,...bench(r,working))
    mesh.position.set(b.x,b.y,b.z)
    mesh.metadata={kind:'block',index:0}
    mesh.isPickable=true
    mesh.computeWorldMatrix(true)
  }
}

// Batch the rules' scan lines in one mesh. Only newly enclosed runs rise.
export function sand(material:StandardMaterial,r:Road){
  const mesh=shape(material,box('#f1d493',0,0,0,1,1,1))
  mesh.isPickable=true
  mesh.metadata={kind:'sand',index:0}
  let revision=-1,previous=new Set<string>(),start=0
  let xyz:number[]=[],rising:number[]=[],levels:number[]=[]
  const top=-t.firmDepth+t.bedRise-0.004
  return (now:number)=>{
    if(r.joints.revision!==revision){
      revision=r.joints.revision
      start=now
      const data=new VertexData(),current=new Set<string>()
      const colors:number[]=[],normals:number[]=[],indices:number[]=[]
      xyz=[]
      rising=[]
      levels=[]
      for(const line of r.joints.runs.values()) for(const {x,z,length,packing} of line){
        const key=x+'/'+z+'/'+length+'/'+packing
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
