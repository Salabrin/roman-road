import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import type {Point} from '../rules/bed.ts'
import type {Road} from '../rules/road.ts'
import {heightAt} from '../rules/walking.ts'
import {shift,turn,mag,sub,unit} from '../rules/polygon.ts'
import {tuning as t} from '../tuning.ts'
import {box,shape} from './shapes.ts'

// Keep the translucent strip behind the hands, but visible through foliage.
// The two outside columns draw the edges on the same terrain samples.
export function spanView(mat:StandardMaterial,r:Road){
  const scene=mat.getScene()
  const band=new Mesh('survey strip',scene)
  const paint=new StandardMaterial('chalk',scene)
  paint.backFaceCulling=false
  paint.specularColor=Color3.Black()
  band.material=paint
  band.hasVertexAlpha=true
  band.isPickable=false
  band.renderingGroupId=1
  const rows=48,across=24
  const fractions=[0,.017,...Array.from({length:across-3},(_,j)=>.02+.96*j/(across-4)),.983,1]
  const positions=new Float32Array((rows+1)*(across+1)*3)
  const colors:number[]=[],indices:number[]=[],normals:number[]=[]
  for(let i=0;i<=rows;i++)for(let j=0;j<=across;j++){
    const k=i*(across+1)+j
    normals.push(0,1,0)
    const edge=j<2||j>across-2
    if(edge)colors.push(1,.82,.32,.97)
    else colors.push(1,1,.82,.41)
    if(i && j)indices.push(k-across-2,k-across-1,k,k-across-2,k,k-1)
  }
  band.setVerticesData('position',positions,true)
  band.setVerticesData('normal',normals)
  band.setVerticesData('color',colors)
  band.setIndices(indices)
  const red=Color3.FromHexString('#ff251b'),pale=Color3.White()
  const rope=new StandardMaterial('hemp',scene)
  rope.disableLighting=true
  const parts=Array.from({length:24},()=>shape(rope,box('#ffffff',0,0,0,.032,.032,1)))
  const marks=Array.from({length:t.maxStretch},(_,i)=>shape(mat,
    box('#48241b',0,0,0,.082,.082,.13),
    box(i===4||i===9?'#f6b22f':'#fff2c4',0,0,0,.087,.087,.055),
    box('#aa321e',0,-.095,0,.034,.14,.102)))
  const tip=shape(mat,box('#58381c',0,.37,0,.055,.74,.055),box('#ffce5a',0,.74,0,.116,.116,.116))
  const all=[band,...parts,...marks,tip]
  for(const m of all)m.renderingGroupId=1
  function hide(){for(const m of all)m.setEnabled(false)}
  function draw(a:Point,b:Point,poly:Point[]|undefined,ok:boolean){
    const delta=sub(b,a),length=mag(delta)
    if(length<.001)return
    const n=turn(unit(delta)),w=t.width/2
    const [left,right,endRight,endLeft]=poly??[shift(a,n,w),shift(a,n,-w),shift(b,n,-w),shift(b,n,w)]
    const leftEdge=sub(endLeft,left),rightEdge=sub(endRight,right)
    let idx=0
    for(let i=0;i<=rows;i++){
      const l=shift(left,leftEdge,i/rows),d=sub(shift(right,rightEdge,i/rows),l)
      for(const u of fractions){
        const p=shift(l,d,u)
        positions[idx++]=p.x
        positions[idx++]=Math.abs(p.x)<=t.walkX+1 && p.z>=t.walkStart-1 && p.z<=t.length+t.walkPast+1?heightAt(r,p)+.022:.022
        positions[idx++]=p.z
      }
    }
    band.updateVerticesData('position',positions,true)
    band.setEnabled(true)
    paint.diffuseColor=ok?pale:red
    paint.emissiveColor=ok?new Color3(.19,.16,.05):new Color3(.22,.01,0)
    rope.emissiveColor=ok?Color3.FromHexString('#fff5cd'):red
    const yaw=Math.atan2(delta.x,delta.z)
    const slack=.55*(1-length/t.maxStretch)
    const y=(f:number)=>.74-4*f*(1-f)*slack
    parts.forEach((m,i)=>{
      const f=i/parts.length,g=(i+1)/parts.length,p=shift(a,delta,(f+g)/2)
      const dz=length/parts.length,dy=y(g)-y(f)
      m.position.set(p.x,(y(f)+y(g))/2,p.z)
      m.rotation.set(-Math.atan2(dy,dz),yaw,0)
      m.scaling.z=Math.hypot(dz,dy)+.003
      m.setEnabled(true)
    })
    marks.forEach((m,i)=>{
      const f=(i+1)/length
      if(f>1.00001)return
      const p=shift(a,delta,f)
      m.position.set(p.x,y(f),p.z)
      m.rotation.y=yaw
      m.setEnabled(true)
    })
    tip.position.set(b.x,0,b.z)
    tip.setEnabled(true)
  }
  hide()
  return {draw,hide}
}
