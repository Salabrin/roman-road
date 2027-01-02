import {sample} from '../src/rules/bed.ts'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {loadFactor} from '../src/rules/paving.ts'
// Read-only probes for the optional Chrome control test.
import type {FreeCamera} from '@babylonjs/core/Cameras/freeCamera'
import type {Road} from '../src/rules/road.ts'
import {under,pavedLength} from '../src/rules/paving.ts'
import {carriedBulk,armfulAt,cuttingCues,stems,canPull,freeRoots,type Sweep} from '../src/rules/clearing.ts'
import {tuning as t} from '../src/tuning.ts'

export function observe(r:Road,camera:FreeCamera,aim:()=>any,angle:()=>number,clearing=false){
  // Read the rendered vertex changes before the rest pose is restored
  // for picking. Compare each branch and its leaves to the prediction.
  const saved=new Map<number,Float32Array>()
  let brushX:Record<number,number>={},moved:number[]=[],brushPose:Record<number,number>={},rocking=0,ring=0
  if(clearing)camera.getScene().onAfterRenderObservable.add(()=>{
    brushX={};moved=[];brushPose={};rocking=ring=0
    for(const m of camera.getScene().meshes){
      if(m.metadata?.kind==='brush'){
        brushPose[m.metadata.index]=m.position.y
        brushX[m.metadata.index]=m.position.x
      }
      if(m.metadata?.kind==='stump')rocking=m.rotation.z
      if(m.name==='root soil'&&m.isEnabled())ring++
      const sections=m.metadata?.sections
      if(!sections||![0,1,2,11,6,52,56,70].includes(m.metadata.index))continue
      const pos=m.getVerticesData('position')!
      let rest=saved.get(m.uniqueId)
      if(!rest){rest=new Float32Array(pos);saved.set(m.uniqueId,rest)}
      for(const {stem,start,end,leaves,stop} of sections){
        const changed=(lo:number,hi:number)=>{
          for(let j=lo;j<hi;j++)if(Math.abs(pos[j]-rest![j])>1e-6)return true
          return false
        }
        if(changed(start,leaves||end))moved.push(stem.seed)
        if(changed(leaves,stop))moved.push(-stem.seed)
      }
    }
  })
  Object.assign(window,{readGame(){
    const {x,z}=camera.position
    const {point,target,offer,inReach,proposal,plan}=aim()
    const pole=camera.getScene().meshes.find(m=>m.metadata?.kind==='pole' && m.metadata.index===-1 && m.isEnabled())
    const mark=pole && {lift:pole.position.y,tilt:Math.hypot(pole.rotation.x,pole.rotation.z),flag:pole.getChildMeshes()[0].rotation.y}
    let lumps=0
    const v=offer?.vertices??r.paving.at(-1)?.vertices
    if(v) under(v,i=>{if(r.bed.depth[i]<t.firmDepth-0.08) lumps++})
    const firm=r.bed.firmness.reduce((a,n)=>a+Number(n===1),0)
    const find=camera.getScene().meshes.find(m=>['loose','exposed'].includes(m.metadata?.kind)&&m.metadata.index===0)
    const stone=find&&{mesh:find.uniqueId,kind:find.metadata.kind,y:find.position.y,vertices:find.getTotalVertices()}
    const shape=camera.getScene().meshes.find(m=>m.metadata?.carried==='stone0')??find
    const box=shape?.getBoundingInfo().boundingBox
    const dimensions=box && [box.extendSize.x*2,box.extendSize.y*2,box.extendSize.z*2,...shape!.absoluteScaling.asArray()]
    const brush=r.brush.map(({wood,...a})=>{
      const mesh=camera.getScene().meshes.find(m=>m.metadata?.kind==='brush'&&m.metadata.index===a.id)
      if(!mesh)return a
      const pos=mesh.getVerticesData('position')!,indices=mesh.getIndices()!
      const tips=[]
      for(let i=0;i<indices.length;i+=Math.max(3,3*Math.floor(indices.length/18))){
        const p=Vector3.Zero()
        for(let j=0;j<3;j++)p.addInPlace(Vector3.FromArray(pos,indices[i+j]*3))
        const {x,y,z}=Vector3.TransformCoordinates(p.scale(1/3),mesh.getWorldMatrix())
        tips.push({x,y,z})
      }
      return {...a,tips}
    })
    const stock=camera.getScene().meshes.find(m=>m.metadata?.stock!==undefined)
    const anchorPose=stock&&[...stock.position.asArray(),...stock.rotation.asArray()]
    const wedge=camera.getScene().getMeshByName('iron wedge')
    const hammer=camera.getScene().getMeshByName('mason hammer')
    const cap=wedge?.isEnabled()?wedge.position:undefined
    const miss=cap&&hammer?.isEnabled()?Vector3.Distance(cap,
      Vector3.TransformCoordinates(new Vector3(-.21,0,0),hammer.getWorldMatrix())):undefined
    const blade=camera.getScene().getMeshByName('billhook')!
    const edge=[-1,1].map(sign=>Vector3.TransformCoordinates(new Vector3(-.055,.347+sign*t.bladeDepth,0),blade.getWorldMatrix()).asArray())
    const cues=plan?cuttingCues(plan as Sweep):[]
    const expected=cues.flatMap(h=>{
      const sections=camera.getScene().meshes.find(m=>m.metadata?.index===r.plants.indexOf(h.plant)&&m.metadata?.sections)?.metadata.sections
      return h.wood.flatMap(stem=>{
        const range=sections.find((s:any)=>s.stem===stem)
        return range.stop>range.leaves?[stem.seed,-stem.seed]:[stem.seed]
      })
    })
    const i=point&&sample(point)
    const print=point&&{firm:r.bed.firmness[i],depth:r.bed.depth[i],ring:r.bed.impression[i]}
    return {print,brushX,bulk:carriedBulk(r),dragging:r.dragging,armIds:r.armful.map(a=>a.id),
      carried:camera.getScene().meshes.filter(m=>m.metadata?.carried?.startsWith('brush')).map(m=>m.metadata.carried),
      fits:point&&armfulAt(r,point,camera.position).map(a=>a.id),brushPose,rocking,ring,cues:cues.map(c=>c.kind),edge,moved,expected,plan:plan&&{angle:plan.angle,centre:plan.centre,shifted:plan.shifted,
        hits:plan.hits.map((h:any)=>({index:r.plants.indexOf(h.plant),sever:h.sever}))},
      chips:camera.getScene().meshes.filter(m=>m.name==='wood chip').length,
      leaves:camera.getScene().meshes.filter(m=>m.name==='falling leaf').length,
      cap:cap?.y,miss,anchorPose,factor:loadFactor(r),dimensions,mark,anchor:proposal?.a,spans:r.line.stretches.map(s=>s.id),missing:r.line.missing,stone,flights:r.soil.flights,landed:r.soil.landed,buried:r.buried.map(a=>({x:a.x,z:a.z,id:a.id,exposure:a.exposure})),accepted:r.line.accepted,closed:r.line.closed,nodes:r.line.nodes,poles:r.line.poles,piles:r.line.bundles,
      obstacles:r.plants.map(({limbs,...a},i)=>[6,52,56].includes(i)?{...a,limbs}:a),boulders:r.boulders,phase:r.line.phase,coins:r.line.coins,impact:r.impact,brush,arm:r.armful.length,stems:r.plants.map(stems),
      stumps:r.plants.filter(a=>a.stump).map(a=>({...a,free:freeRoots(r,a),pull:canPull(r,a)})),
      x,z,eye:camera.position.y,point,target,offer,inReach,green:r.green,lumps,angle:angle(),
      block:r.block,b:r.boulders[0],plants:r.plants.filter(a=>a.cuts && a.z<4 && Math.abs(a.x)<2.4),
      stack:r.stack,held:r.held,loose:r.loose,count:r.paving.length,metres:pavedLength(r),firm,bite:r.biteSeed,
      last:r.paving.at(-1),sand:r.joints.runs.size}
  }})
}
