import type {Run} from '../rules/joints.ts'
import { stoneMesh } from './mineral.ts'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import {timbers} from '../rules/cradle.ts'
import {stock} from '../rules/masonry.ts'
import {dot,edges,range} from '../rules/polygon.ts'
import { Matrix,Quaternion,Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Road } from '../rules/road.ts'
import { tuning as t } from '../tuning.ts'
import { block, box, shape, taper } from './shapes.ts'

export function stoneFace(r:Road,id:number){
  const slab=r.slabs.get(id)
  const stone=slab??r.raw.get(id)!
  return block(id,stone.vertices,stone.height,!slab)
}

const timber={heart:'#935735',light:'#bc8050',edge:'#714024',knot:'#653820',end:'#cf9560',peg:'#51362c'}
export function cradle(hammer=true,end=-1){
  const c=timber,h=t.blockHeight
  const parts:VertexData[]=[]
  for(const {x,z,w,d,h:height,base} of timbers){
    const centre=base+height/2
    parts.push(box(!base?c.edge:z?c.heart:c.light,x,centre,z,w,height,d))
    if(!base){
      for(const side of [-1,1]){
        const end=z+side*d/2
        parts.push(box(c.end,x,centre,end,w-.01,height-.012,.005),
          box(c.heart,x,centre+.04,end,w*.68,.006,.008),
          box(c.light,x,centre-.075,end,w*.84,.009,.008),
          box(c.heart,x+side*w/2,.03,z,.005,.025,d))
      }
      continue
    }
    if(!z)continue
    for(const side of [-1,1]){
      parts.push(box(c.end,side*w/2,centre,z,.004,height-.008,d-.008),
        box(c.light,0,h-.008,z+side*(d/2-.006),w,.016,.013),
        box(c.edge,0,base+.012,z+side*d/2,w,.023,.003))
    }
    for(let k=0;k<8;k++){
      const u=Math.sin(k*8+z*23)
      parts.push(box(k%2?c.light:c.edge,.35*u,h+.001,z+(k-3.5)*.016,.48+.26*u,.002,.0025))
    }
    for(const tie of timbers)if(tie.base&&!tie.z){
      parts.push(box(c.edge,tie.x,h+.001,z,tie.w,.004,d-.018),
        box(c.light,tie.x,h+.004,z,tie.w-.008,.004,d-.025),
        taper(c.peg,tie.x,h+.008,z,.046,.046,.011,0,8))
    }
  }
  if(hammer){
    // Stow across the free end, clear of the standing heel or offcut.
    const x=end*(t.railLength/2-.15)
    parts.push(
      box('#c28b51',x,h+.039,.047,.051,.051,.41),
      box('#503326',x,h+.039,.19,.055,.055,.18),
      box('#444855',x,h+.062,-.15,.265,.124,.122),
      box('#aab3b8',x+.135,h+.062,-.15,.04,.134,.136))
  }
  return parts
}

function fracture(r:Road,growth:number){
  const s=stock(r),n=r.block.crack!
  const points:Vector3[]=[]
  if(s.piece){
    const span=range(s.vertices,n),mid=(span.lo+span.hi)/2
    for(const {a,b} of edges(s.vertices)){
      const f=dot(a,n)-mid,g=dot(b,n)-mid
      if((f<0)!==(g<0))points.push(new Vector3(a.x+(b.x-a.x)*f/(f-g),s.height/2+.002,a.z+(b.z-a.z)*f/(f-g)))
    }
    points.splice(1,0,Vector3.Lerp(points[0],points[1],.5))
  }else{
    const v=s.vertices,top=v.indexOf(v.reduce((a,b)=>a.x<b.x?a:b))
    for(let k=-1;k<=2;k++){
      const a=v[(top+k+v.length)%v.length]
      points.push(new Vector3(a.x*1.015,s.height/2-t.bedRise,a.z*1.015))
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
      // Spread in both directions from the top of the wedge seam.
      const step=i===1?9-j:(i-2)*8+j
      if(step<=growth*(s.piece?8:16))parts.push(box('#30282a',0,0,0,.018,.014,d.length()+.006).transform(Matrix.Compose(Vector3.One(),rot,Vector3.Lerp(a,b,.5))))
      a=b
    }
  }
  return parts
}
export function workshop(material:StandardMaterial,r:Road){
  let mesh:ReturnType<typeof shape>|undefined,load:typeof mesh,key=''
  return (working:boolean,opening=Infinity)=>{
    const growth=r.block.crack?Math.min(1,Math.max(1,Math.ceil(opening/25))/4):0
    const b=r.block
    const next=[b.x,b.y,b.z,b.carried,b.load,b.hits,growth,working].join('/')
    if(next===key)return
    key=next
    mesh?.dispose()
    load?.dispose()
    if(b.carried)return
    mesh=shape(material,...cradle(!working&&b.load===null,b.offset<0?1:-1))
    mesh.position.set(b.x,b.y,b.z)
    mesh.metadata={kind:'block',index:0}
    mesh.isPickable=true
    if(b.load===null)return
    const s=stock(r)
    const centre=s.piece?0:s.height/2
    const parts=[block(s.id,s.vertices,s.height,!s.piece,b.hits>0),...b.crack?fracture(r,growth):[]]
    // Keep the mesh transform at the fixed heel. The front cap and
    // fracture recede in local coordinates as the prism shortens.
    if(centre)for(const part of parts)part.transform(Matrix.Translation(0,centre,0))
    load=stoneMesh(material,...parts)
    load.position.set(s.x,s.y,s.z)
    load.rotation.set(0,s.yaw,s.tilt)
    load.metadata={kind:'block',index:0,stock:s.id,centre}
    load.isPickable=true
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
