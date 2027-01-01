import {Matrix,Vector3} from '@babylonjs/core/Maths/math.vector'
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {CreatePlane} from '@babylonjs/core/Meshes/Builders/planeBuilder'
import type {Mesh} from '@babylonjs/core/Meshes/mesh'
import type {FreeCamera} from '@babylonjs/core/Cameras/freeCamera'
import {box,shape,taper} from './shapes.ts'
import {cartAt,preview,poleLocked} from '../rules/line.ts'
import {heightAt} from '../rules/walking.ts'
import {spanView} from './cord.ts'
import {mag,sub} from '../rules/polygon.ts'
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
  const red='#c13021',ivory='#ffedd0'
  function pennant(y:number){
    return [box(red,.4,y,0,.8,.43,.055),box(gold,.76,y,0,.08,.43,.06),
      box(ivory,.26,y,0,.18,.18,.063,Math.PI/4)]
  }
  function post(p:Point,gate:boolean,index:number,moving=false){
    const destination=gate&&index===1
    const h=destination?7.4:gate?3.1:2.9
    const flag=destination?[
      box(wood,0,h,0,2.6,.105,.105),
      box(gold,0,h-1.46,0,2.15,2.87,.09),
      box(red,0,h-1.42,0,1.96,2.65,.11),
      box(gold,0,h-1.4,0,1.06,1.06,.13,Math.PI/4),
      box(red,0,h-1.4,0,.68,.68,.15,Math.PI/4),
      box(gold,0,h-1.4,0,.32,.32,.17,Math.PI/4),
      box(gold,1.05,h-1.46,.59,.075,2.87,1.25),box(red,1.05,h-1.42,.59,.09,2.65,1.08)
    ]:gate||moving?[]:pennant(h-.215)
    const mesh=shape(mat,box(moving?'#d58e33':wood,0,h/2,0,gate ? .15 : .085,h,gate ? .15 : .085),
      ...[0,1,2].flatMap(i=>[box(ivory,0,.68+i*.52,0,.17,.46,.17),box(red,0,.69+i*.52,0,.18,.23,.18)]),
      box(gold,0,h+.06,0,.19,.13,.19),...flag)
    mesh.position.set(p.x,0,p.z)
    mesh.isPickable=true
    mesh.metadata={kind:gate?'gate':'pole',index}
    return mesh
  }
  const gates=[post({x:0,z:0},true,0),post({x:0,z:l.end},true,1)]
  // Keep the stationary pole as the hit target. Only its drawing lifts
  // or shakes, so the pointer can stay on a stripe or the flag's edge.
  const moving=post({x:0,z:0},false,-1,true)
  const cloth=shape(mat,...pennant(0))
  cloth.parent=moving
  cloth.position.y=2.9-.215
  moving.isPickable=false
  moving.setEnabled(false)
  let shake:{id:number,start:number}|undefined
  function refuse(id:number,start:number){shake={id,start}}
  function mark(aimed:number|undefined,now:number){
    if(shake && now-shake.start>=t.refusalMs)shake=undefined
    const id=shake?.id??aimed
    const pole=stakes.find(m=>m.metadata.index===id)
    for(const m of stakes)m.visibility=m===pole?0:1
    moving.setEnabled(!!pole)
    if(!pole || id===undefined)return
    moving.metadata.marked=id
    const locked=poleLocked(r,id)
    moving.position.copyFrom(pole.position)
    if(!locked)moving.position.y=.18
    const age=shake?(now-shake.start)/t.refusalMs:0
    const wobble=.095*Math.sin(age*Math.PI*6)*(1-age)
    moving.rotation.set(-Math.sin(camera.rotation.y)*wobble,0,-Math.cos(camera.rotation.y)*wobble)
    cloth.rotation.y=.44*Math.sin(now*.013)
    cloth.rotation.z=.14*Math.sin(now*.019)
  }
  function pile(p:Point,index:number,count:number){
    const mesh=shape(mat,...Array.from({length:count},(_,i)=>{
      const y=.052+.087*Math.floor(i/4),z=(i%4-1.5)*.09
      return [box('#995c33',0,y,z,2.9,.085,.085),box('#ffefc9',1.36,y,z,.16,.086,.085),
        box('#ae3227',-1.36,y,z,.16,.086,.085)]
    }).flat(),...[-1,1].map(k=>box('#5a3924',k*.43,.13,0,.06,.265,.38)))
    mesh.position.set(p.x,0,p.z)
    mesh.metadata={kind:index===-1?'poles':'bundle',index}
    mesh.isPickable=true
    return mesh
  }
  pile({x:-1.42,z:-1.15},-1,t.bundle)
  const furrows:Mesh[]=[],stakes:Mesh[]=[]
  const spans=[spanView(mat,r),spanView(mat,r)]
  const marker=shape(mat,box('#54291c',0,0,0,.37,.37,.37,Math.PI/4),
    box(gold,0,0,0,.31,.31,.40,Math.PI/4),box('#fffcdf',0,0,0,.16,.16,.42,Math.PI/4))
  marker.position.y=1.51
  marker.renderingGroupId=1
  marker.setEnabled(false)
  function align(m:Mesh,a:Point,b:Point,h:number){
    m.position.set((a.x+b.x)/2,h,(a.z+b.z)/2)
    m.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)
    m.scaling.z=mag(sub(a,b))
  }
  let revision=-1,bundles=-1
  const piles:Mesh[]=[]
  function caption(p:Point,text:string,invalid:boolean){
    const view=camera.viewport.toGlobal(innerWidth,innerHeight)
    const pos=Vector3.Project(new Vector3(p.x,.74,p.z),Matrix.IdentityReadOnly,scene.getTransformMatrix(),view)
    if(stretch.textContent!==text)stretch.textContent=text
    stretch.classList.toggle('invalid',invalid)
    stretch.hidden=false
    const x=pos.z>1?innerWidth/2:pos.x,y=pos.z>1?innerHeight*.78:pos.y
    stretch.style.left=Math.min(innerWidth-102,Math.max(102,x))+'px'
    stretch.style.top=Math.min(innerHeight*.8,Math.max(innerHeight*.24,y-46))+'px'
  }
  let cueUntil=0
  function wrongStart(){cueUntil=performance.now()+t.gateCueMs}
  function target(point?:Point){
    if(!point || !l.poles || l.closed)return
    const v=preview(r,point)
    // Test the cord end, not the distant ray hit. The gate post can
    // be touched at eye height, a stake in open ground starts at the feet.
    const eye=camera.position
    const toEnd=mag(sub(eye,v.b))
    const near=toEnd<=t.reach && (v.snap||Math.hypot(toEnd,eye.y-heightAt(r,v.b))<=t.reach)
    return {...v,near}
  }
  function sync(){
    if(bundles!==l.bundles.length){
      bundles=l.bundles.length
      for(const m of piles.splice(0))m.dispose()
      l.bundles.forEach((p,i)=>piles.push(pile(p,i,p.count)))
    }
    if(revision!==l.revision){
      revision=l.revision
      shake=undefined
      for(const m of [...furrows.splice(0),...stakes.splice(0)])m.dispose()
      l.nodes.forEach((p,i)=>{
        if(i===l.missing)return
        const pole=post(p,false,i)
        if(!i||p.z===l.end&&p.x===0){
          pole.position.x+=.2
          pole.isPickable=!!i
        }
        stakes.push(pole)
      })
      gates[1].metadata={kind:l.closed?'pole':'gate',index:l.nodes.length-1}
      for(const s of l.stretches)for(const [a,b] of [[s.poly[0],s.poly[3]],[s.poly[1],s.poly[2]]]){
        const m=shape(mat,box('#733e20',0,0,0,.155,.018,1),
          box('#d6a469',.072,.017,0,.049,.044,1),box('#bd8145',-.07,.012,0,.04,.035,1))
        align(m,a,b,.01)
        furrows.push(m)
      }
    }
  }
  function draw(v:ReturnType<typeof target>,aimed:number|undefined,now:number){
    sign()
    mark(aimed,now)
    marker.setEnabled(false)
    for(const span of spans)span.hide()
    stretch.hidden=true

    // Show how the existing furrows will meet the new edge at the mitre.
    l.stretches.forEach((s,k)=>{
      const poly=v?.legal?v.stretches[s.id].poly:s.poly
      align(furrows[k*2],poly[0],poly[3],.01)
      align(furrows[k*2+1],poly[1],poly[2],.01)
    })
    if(l.poles&&!l.nodes.length){
      const atPost=!!v?.legal && v.near
      marker.setEnabled(atPost)
      if(atPost)cueUntil=0
      if(performance.now()<cueUntil){
        stretch.hidden=false
        stretch.textContent=v?.legal?words.closer:words.reason.start
        stretch.classList.add('invalid')
        stretch.style.left='50%'
        stretch.style.top='55%'
      }
      return
    }
    cueUntil=0
    if(!v)return
    const ok=v.legal&&v.near
    const next=v.nodes[v.i+1]
    spans[0].draw(v.a,v.b,v.stretches[v.i-1]?.poly,ok)
    if(next)spans[1].draw(v.b,next,v.stretches[v.i]?.poly,ok)
    const length=words.preview(v.length)
    const reason=v.reason?words.reason[v.reason]:!v.near?words.closer:''
    caption(v.b,reason?length+' · '+reason:length,!ok)
  }
  function end(){
    const p=drive(r)
    document.body.classList.add('delivered')
    scene.getTransformNodeByName('foreground')!.setEnabled(false)
    for(const mesh of [...gates,...stakes,marker,moving])mesh.setEnabled(false)
    spans.forEach(span=>span.hide())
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
  return {sync,target,wrongStart,refuse,draw,end}
}
