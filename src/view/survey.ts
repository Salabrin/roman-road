import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {CreatePlane} from '@babylonjs/core/Meshes/Builders/planeBuilder'
import type {Mesh} from '@babylonjs/core/Meshes/mesh'
import type {FreeCamera} from '@babylonjs/core/Cameras/freeCamera'
import {box,shape,taper} from './shapes.ts'
import {cartAt,preview} from '../rules/line.ts'
import {mag,sub,turn,unit,shift} from '../rules/polygon.ts'
import type {Road} from '../rules/road.ts'
import type {Point} from '../rules/bed.ts'
import {tuning as t} from '../tuning.ts'
import {words} from '../words.ts'

function tablet(material:StandardMaterial,r:Road){
  const scene=material.getScene()
  const wood=shape(material,box('#67422d',0,.58,0,.19,1.16,.2),box('#653521',0,1.18,0,1.92,1.28,.13),
    box('#b07940',0,1.82,0,1.99,.055,.16),box('#b07940',0,.54,0,1.99,.055,.16))
  wood.position.set(-3,0,-.66)
  wood.metadata={kind:'tablet',index:0}
  wood.isPickable=true
  const face=CreatePlane('tablet',{width:1.8,height:1.16},scene)
  face.position.set(-3,1.18,-.77)
  face.isPickable=false
  const mat=new StandardMaterial('wax',scene)
  face.material=mat
  const tex=new DynamicTexture('contract',{width:900,height:580},scene,true)
  mat.emissiveTexture=tex
  mat.disableLighting=true
  mat.specularColor=Color3.Black()
  const c=tex.getContext() as CanvasRenderingContext2D
  let shown:boolean|undefined
  return ()=>{
    const accepted=r.line.accepted
    if(shown===accepted)return
    shown=accepted
    c.fillStyle='#f6dfa9';c.fillRect(0,0,900,580)
    c.strokeStyle='#9f6438';c.lineWidth=5;c.strokeRect(18,18,864,544)
    c.textAlign='center'
    const text=(s:string,y:number,size:number,col='#442818')=>{
      c.fillStyle=col;c.font='bold '+size+'px Georgia,serif';c.fillText(s,450,y)
    }
    text(words.contract,113,50,'#923826')
    c.fillRect(130,151,640,4)
    text(words.route,250,60)
    text(words.reward(t.fee),360,78)
    c.fillStyle=accepted?'#355742':'#913e27';c.fillRect(174,416,552,99)
    text(accepted?words.accepted:words.accept,481,46,'#fff3d2')
    tex.update()
  }
}

function cart(material:StandardMaterial){
  const body=shape(material,box('#653820',0,.45,0,1.18,.16,1.74),
    ...[-1,1].flatMap(d=>[box('#aa6b36',d*.57,.76,0,.095,.53,1.74),
      box('#915631',0,.75,d*.84,1.12,.54,.08),box('#633420',d*.37,.46,1.32,.09,.09,1.65),
      box('#e1b86a',d*.23,.82,0,.43,.68,1.05)]))
  const wheels=[-1,1].flatMap(d=>[-1,1].map(k=>{
    const mesh=shape(material,taper('#472a21',0,0,0,.85,.85,.12,Math.PI/2,18),
      taper('#ba8043',0,0,0,.69,.69,.13,Math.PI/2,18),
      ...[0,1,2,3].map(i=>box('#77422d',0,0,0,.14,.72,.052,0,i*Math.PI/4)),
      taper('#382826',0,0,0,.18,.18,.2,Math.PI/2))
    mesh.position.set(.72*d,.43,.57*k)
    mesh.parent=body
    return mesh
  }))
  body.setEnabled(false)
  return (r:Road)=>{
    const p=cartAt(r)!
    body.setEnabled(true)
    body.position.set(p.x,.012,p.z)
    body.rotation.y=p.yaw
    for(const w of wheels)w.rotation.x=r.line.travel/.425
    return p
  }
}

export function surveyView(mat:StandardMaterial,r:Road,camera:FreeCamera){
  const l=r.line,scene=mat.getScene()
  const sign=tablet(mat,r),drive=cart(mat)
  const gold='#ffd260',wood='#73452b'
  const stretch=document.querySelector<HTMLElement>('#stretch')!
  function post(p:Point,gate:boolean,index:number){
    const h=gate?2.9:1.65
    const mesh=shape(mat,box(wood,0,h/2,0,.09,h,.09),box('#ffedd0',0,h-.23,0,.106,.41,.106),
      box('#a33024',0,h-.23,0,.11,.115,.11),box(gold,0,h,0,.12,.1,.12),
      ...(gate?[box('#a93825',.4,h-.24,0,.75,.47,.05),box(gold,.76,h-.24,0,.07,.47,.06)]:[]))
    mesh.position.set(p.x,0,p.z)
    mesh.isPickable=true
    mesh.metadata={kind:gate?'gate':'pole',index}
    return mesh
  }
  const gates=[post(l.nodes[0],true,0),post({x:0,z:l.end},true,1)]
  function pile(p:Point,index:number,count:number){
    const mesh=shape(mat,...Array.from({length:count},(_,i)=>{
      const y=.052+.083*Math.floor(i/4),z=(i%4-1.5)*.09
      return [box('#995c33',0,y,z,1.65,.082,.08),box('#ffefc9',.74,y,z,.16,.086,.085),
        box('#ae3227',-.74,y,z,.16,.086,.085)]
    }).flat(),...[-1,1].map(k=>box('#5a3924',k*.43,.13,0,.06,.265,.38)))
    mesh.position.set(p.x,0,p.z)
    mesh.metadata={kind:index===-1?'poles':'bundle',index}
    mesh.isPickable=true
    return mesh
  }
  pile({x:-1.42,z:-1.15},-1,t.bundle)
  const furrows:Mesh[]=[],stakes:Mesh[]=[]
  const cord=[true,false].map(ok=>Array.from({length:6},(_,i)=>{
    const m=shape(mat,box(ok?(i%3?gold:'#fff7dd'):'#fc4931',0,0,0,i%3?.057:.026,.024,1))
    m.renderingGroupId=1
    return m
  }))
  function align(m:Mesh,a:Point,b:Point,h:number){
    m.position.set((a.x+b.x)/2,h,(a.z+b.z)/2)
    m.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)
    m.scaling.z=mag(sub(a,b))
  }
  let revision=-1,bundles=-1
  const piles:Mesh[]=[]
  function draw(point:Point|undefined,inReach:boolean){
    sign()
    if(bundles!==l.bundles.length){
      bundles=l.bundles.length
      for(const m of piles.splice(0))m.dispose()
      l.bundles.forEach((p,i)=>piles.push(pile(p,i,p.count)))
    }
    if(revision!==l.revision){
      revision=l.revision
      for(const m of [...furrows.splice(0),...stakes.splice(0)])m.dispose()
      l.nodes.forEach((p,i)=>{
        if(i&&i!==l.missing&&(!l.closed||i<l.nodes.length-1))stakes.push(post(p,false,i))
      })
      gates[1].metadata={kind:l.closed?'pole':'gate',index:l.nodes.length-1}
      for(const s of l.stretches)for(const [a,b] of [[s.poly[0],s.poly[3]],[s.poly[1],s.poly[2]]]){
        const m=shape(mat,box('#733e20',0,0,0,.155,.018,1),
          box('#d6a469',.072,.017,0,.049,.044,1),box('#bd8145',-.07,.012,0,.04,.035,1))
        align(m,a,b,.01)
        furrows.push(m)
      }
    }
    for(const m of cord.flat())m.setEnabled(false)
    stretch.hidden=true
    if(!point||!l.poles||l.closed)return
    const v=preview(r,point)
    const ok=v.legal&&inReach
    const lines=cord[ok?0:1]
    stretch.textContent=words.preview(v.length)
    stretch.classList.toggle('invalid',!ok)
    stretch.hidden=false
    function span(a:Point,b:Point,i:number){
      if(mag(sub(a,b))<.001)return
      const n=turn(unit(sub(b,a)))
      for(const [j,k] of [0,-1,1].entries()){
        const m=lines[i+j]
        m.setEnabled(true)
        const poly=v.stretches[i?v.i:v.i-1]?.poly
        if(poly&&k)align(m,poly[k<0?1:0],poly[k<0?2:3],.048)
        else align(m,shift(a,n,t.width/2*k),shift(b,n,t.width/2*k),k?.048:.43)
      }
    }
    span(v.a,v.b,0)
    if(v.nodes[v.i+1])span(v.b,v.nodes[v.i+1],3)
  }
  function end(){
    const p=drive(r)
    document.body.classList.add('delivered')
    scene.getTransformNodeByName('foreground')!.setEnabled(false)
    for(const mesh of [...gates,...stakes,...cord.flat()])mesh.setEnabled(false)
    camera.position.set(p.x-3.6*Math.sin(p.yaw),3.6,p.z-3.6*Math.cos(p.yaw))
    camera.rotation.set(.6,p.yaw,0)
    if(l.phase!=='summary')return
    const summary=document.querySelector('section')!
    if(!summary.hidden)return
    if(document.pointerLockElement)document.exitPointerLock()
    const seconds=Math.floor(l.elapsed/1000)
    const duration=words.duration(seconds)
    summary.querySelector('h1')!.textContent=words.delivered
    const values=[words.distance(l.length),duration,l.laid,l.coins]
    words.labels.forEach((label,i)=>{
      const dt=document.createElement('dt'),dd=document.createElement('dd')
      dt.textContent=label;dd.textContent=String(values[i])
      summary.querySelector('dl')!.append(dt,dd)
    })
    const restart=summary.querySelector('button')!
    restart.textContent=words.restart
    restart.onclick=()=>{
      location.hash='site-'+((r.seed+1)>>>0)
      location.reload()
    }
    summary.hidden=false
  }
  return {draw,end}
}
