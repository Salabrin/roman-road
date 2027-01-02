import {Matrix} from '@babylonjs/core/Maths/math.vector'
import type {Mesh} from '@babylonjs/core/Meshes/mesh'
import type {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import type {Tool} from '../content.ts'
import type {Road} from '../rules/road.ts'
import type {Point} from '../rules/bed.ts'
import {armfulAt,canPull,rootRing} from '../rules/clearing.ts'
import {tuning as t} from '../tuning.ts'
import type {Target} from './land.ts'
import {surfaceHeight} from './surface.ts'
import {crumb,shape} from './shapes.ts'

// Draw cues only for the action the player could take now. Rest the
// meshes before the next pick so the cues cannot move a target.
export function clearingWork(material:StandardMaterial,r:Road,ground:Mesh[][],
  brush:Map<number,{mesh:Mesh}>){
  type Patch=Point & {y:number,dug:number}
  let soil:Mesh|undefined
  let previous:Patch[]=[]
  const raised=new Map<Mesh,number>()
  let rocking:Mesh|undefined
  function draw(now:number,tool:Tool,target?:Target,p?:Point){
    const stump=p&&tool==='spade'&&r.plants.find(a=>a.stump&&Math.hypot(p.x-a.x,p.z-a.z)<t.roots*1.75)
    const patches:Patch[]=[]
    if(stump&&!canPull(r,stump))rootRing(r,stump,(q,dug)=>{
      if(dug<1)patches.push({...q,y:surfaceHeight(r,q.x,q.z),dug})
    })
    if(patches.length){
      // Batch the disturbed soil. Rebuild only when the ground changes.
      if(!soil||patches.length!==previous.length||patches.some(({x,y,z,dug},i)=>{
        const q=previous[i]
        return q.x!==x||q.y!==y||q.z!==z||q.dug!==dug
      })){
        previous=patches
        soil?.dispose()
        const clods=patches.map(({x,y,z,dug},i)=>{
          const d=Math.sin(x*173+z*41),f=Math.cos(x*97-z*251)
          return crumb(i%3?'#995a33':'#ab683c')
            .transform(Matrix.Scaling(.129+.034*d,(1-dug)*(.05+.024*f),.126+.035*f))
            .transform(Matrix.Translation(x+.024*f,y,z+.026*d))
        })
        soil=shape(material,...clods)
        soil.name='root soil'
      }
      soil.position.y=.009*Math.sin(now*.007)
    }
    soil?.setEnabled(!!patches.length)
    if(!p||tool!=='hands'||r.armful.length||r.stack.length||r.line.poles||r.block.carried)return
    if(target?.kind==='stump'&&canPull(r,r.plants[target.index])){
      rocking=ground[target.index].find(m=>m.metadata.kind==='stump')
      if(rocking)rocking.rotation.z=.15*Math.sin(now*.009)
    }
    if(target?.kind==='brush'){
      for(const a of armfulAt(r,p)){
        const mesh=brush.get(a.id)?.mesh
        if(!mesh)continue
        raised.set(mesh,mesh.position.y)
        mesh.position.y+=.029*(1+Math.sin(now*.008))
      }
    }
  }
  function restore(){
    for(const [m,y] of raised){m.position.y=y;m.computeWorldMatrix(true)}
    raised.clear()
    if(rocking){
      rocking.rotation.z=0
      rocking.computeWorldMatrix(true)
      rocking=undefined
    }
  }
  return {draw,restore}
}
