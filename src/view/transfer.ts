import {Matrix,Quaternion,Vector3} from '@babylonjs/core/Maths/math.vector'
import type {Scene} from '@babylonjs/core/scene'
import type {AbstractMesh} from '@babylonjs/core/Meshes/abstractMesh'
import {tuning as t} from '../tuning.ts'
import type {Order,Road} from '../rules/road.ts'

type Pose={position:Vector3,rotation:Quaternion}
function pose(mesh:AbstractMesh,offset=Vector3.Zero()):Pose{
  const world=mesh.computeWorldMatrix(true),rotation=new Quaternion()
  world.decompose(undefined,rotation)
  return {position:Vector3.TransformCoordinates(offset,world),rotation}
}

// Orders still take effect immediately. Interpolate only the drawing;
// picking, physics and subsequent orders see the true destination.
export function transfers(scene:Scene,r:Road){
  const flights=new Map<string,{start:number,from:Pose,brush:boolean,ms:number}>()
  let frozen:AbstractMesh[]=[]
  function restore(){
    for(const m of frozen)if(!m.isDisposed())m.unfreezeWorldMatrix()
    frozen=[]
  }
  function held(){
    return new Map(scene.meshes.filter(m=>m.metadata?.carried).map(m=>[m.metadata.carried as string,m]))
  }
  function before(order:Extract<Order,{tool:'hands'}>){
    const from=new Map<string,Pose>(),n=r.line.poles
    const target=order.target
    const find=(kind:string,id?:number)=>scene.meshes.find(m=>m.isEnabled()&&m.metadata?.kind===kind&&
      (id===undefined||m.metadata.index===id))
    const carried=held()
    for(const [key,m] of carried)from.set(key,pose(m))
    if(target==='paved'||target==='loose'||target==='block'){
      const m=find(target,'id' in order?order.id:undefined)
      if(m)from.set(target==='block'?'bench':'stone'+m.metadata.index,pose(m))
    }else if(target==='gather'){
      for(const m of scene.meshes)if(m.metadata?.kind==='brush')from.set('brush'+m.metadata.index,pose(m))
    }else if(target==='pull'){
      const stump=find('stump',order.id)
      if(stump)from.set('brush'+r.nextBundle,pose(stump))
    }else if(target==='unplant'){
      const pole=find('pole',-1)??find('pole',order.id)
      if(pole)from.set('pole'+n,pose(pole,new Vector3(0,1.45,0)))
    }else if(target==='poles'||target==='bundle'){
      const pile=find(target,'id' in order?order.id:undefined)
      const count='id' in order?r.line.bundles[order.id]?.count??0:t.bundle
      if(pile)for(let j=0;j<count;j++)from.set('pole'+j,pose(pile,new Vector3(0,.052+.087*Math.floor(j/4),(j%4-1.5)*.09)))
    }
    const index=r.line.missing<0?r.line.nodes.length:r.line.missing
    return ()=>{
      const start=performance.now()
      const keys=[...r.stack.map(id=>'stone'+id),...r.armful.map(a=>'brush'+a.id),
        ...Array.from({length:r.line.poles},(_,i)=>'pole'+i)]
      if(r.block.carried)keys.push('bench')
      for(const [key,origin] of from){
        const carrying=keys.includes(key)
        if(carrying===carried.has(key))continue
        // In hand the shaft runs along X, in the ground along Y.
        if(target==='plant'||target==='unplant')origin.rotation.multiplyInPlace(
          Quaternion.RotationAxis(Vector3.Forward(),carrying?Math.PI/2:-Math.PI/2))
        flights.delete(key)
        const dest=carrying?key:target==='plant'?'post'+index:target==='leave'?'bundle'+(r.line.bundles.length-1):'world'+key
        flights.set(dest,{start,from:origin,brush:target==='discard',ms:target==='gather'?t.gatherMs:t.pickupMs})
      }
    }
  }
  function draw(now:number){
    if(!flights.size)return
    for(const m of scene.meshes){
      const a=m.metadata
      if(!a||!m.isEnabled()||!m.visibility)continue
      const key=a.carried??(a.kind==='block'?(a.stock!==undefined?'worldstone'+a.stock:'worldbench'):
        a.kind==='brush'?'worldbrush'+a.index:a.kind==='pole'?'post'+(a.marked??a.index):a.kind==='bundle'?'bundle'+a.index:
        a.kind==='loose'||a.kind==='paved'?'worldstone'+a.index:'')
      const f=flights.get(key)
      if(!f)continue
      const u=Math.max(0,Math.min(1,(now-f.start)/f.ms))
      if(u>=1)continue
      const centre=key.startsWith('post')?new Vector3(0,1.45,0):new Vector3(0,a.centre??0,0)
      const end=pose(m,centre),k=u*u*(3-2*u)
      const q=Quaternion.Slerp(f.from.rotation,end.rotation,k)
      const p=Vector3.Lerp(f.from.position,end.position,k)
      if(f.brush){
        const phase=a.index*2.4
        p.x+=.65*Math.cos(phase)*k*(1-k)
        p.z+=.65*Math.sin(phase)*k*(1-k)
        p.y+=(2.2+.62*Math.sin(phase))*k*(1-k)
      }else p.y+=.34*k*(1-k)
      p.subtractInPlace(centre.applyRotationQuaternion(q))
      m.freezeWorldMatrix(Matrix.Compose(Vector3.One(),q,p))
      frozen.push(m)
    }
    for(const [k,f] of flights)if(now-f.start>=f.ms)flights.delete(k)
  }
  return {before,draw,restore}
}
