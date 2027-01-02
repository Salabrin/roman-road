import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { box, shape, taper } from './shapes.ts'
import { tuning as t } from '../tuning.ts'

const iron='#454854', edge='#adb7c0', steel='#697180'
// Origin at the striking face. The thin edge points down into the seam.
export function wedge(material:StandardMaterial){
  const blade=box(steel,0,-.103,0,.073,.144,.092)
  const xyz=blade.positions!
  for(let i=0;i<xyz.length;i+=3)if(xyz[i+1]<-.1)xyz[i]*=.12
  const mesh=shape(material,blade,
    box(iron,0,-.034,0,.088,.047,.101),
    box(edge,0,-.008,0,.093,.016,.107))
  mesh.name='iron wedge'
  mesh.metadata={kind:'block',index:0}
  return mesh
}

export function heads(material:StandardMaterial) {
  const socket = () => [
    box('#573425',0,0,0,0.088,0.222,0.084),
    box('#c9834a',0,0.112,0,0.082,0.012,0.078),
    box(iron,0,0,0,0.17,0.18,0.144),
    box(steel,0,-0.104,0,0.099,0.038,0.092),
  ]
  const pick=shape(material,...socket(),
    taper(iron,-0.155,-0.01,0,0.147,0.102,0.218,1.72,6),
    taper(steel,-0.316,-0.05,0,0.11,0.069,0.143,1.94,6),
    taper(edge,-0.43,-0.103,0,0.074,0,0.124,2.05,6),
    taper(iron,0.162,-0.015,0,0.136,0.085,0.196,-1.76,6),
    box(steel,0.303,-0.055,0,0.138,0.076,0.142,-0.43),
    box(edge,0.375,-0.089,0,0.044,0.047,0.158,-0.43))
  const hammer=shape(material,...socket(),
    box(steel,-0.122,0,0,0.119,0.123,0.121),
    box(edge,-0.194,0,0,0.032,0.148,0.144),
    box(steel,0.117,0,0,0.108,0.094,0.115),
    box(edge,0.18,0,0,0.046,0.061,0.117))
  hammer.name='mason hammer'
  return {pick,hammer}
}

// Animate a rigid head and shaft together. The impact pose is solved
// backwards from the working end, including the bend in the pick point.
export function swing(mining:boolean,age:number,contact:Vector3,low:number,variation:number,wedged:boolean,hard:boolean,up?:Vector3) {
  const strike=mining?t.pickContactMs:t.hammerContactMs
  const beat=mining?t.pickMs:t.hammerMs
  const wind=strike-t.pickDriveMs+12*variation
  const stop=strike+(wedged?99:t.pickStopMs)
  const delay=28+variation*8
  const ease=(n:number)=>n*n*(3-2*n)
  const lift=age<wind ? ease(Math.max(0,(age-delay)/(wind-delay))) : age<strike ? 1-((age-wind)/(strike-wind))**2.65 : 0
  const hit=age<wind ? 0 : age<strike ? 1-lift : age<=stop ? 1 : 1-ease((age-stop)/(beat-stop))
  const lever=wedged?Math.sin(Math.PI*Math.max(0,Math.min(1,(age-strike-44)/135))):0
  const recoil=age>stop ? Math.sin(Math.PI*(age-stop)/(beat-stop))**2 : 0
  const rest=1-lift-hit
  const mix=(a:Vector3,b:Vector3,c:Vector3)=>a.scale(rest).add(b.scale(lift)).add(c.scale(hit))
  const shaft=mix(new Vector3(0.16,0.76,0.63),new Vector3(0.13,0.91,0.40),
    new Vector3(-0.36+lever*0.32,0.78,0.51+lever*0.32)).normalize()
  // For the hammer, turn the flat face square to the wedge cap.
  if(up){
    const grip=Vector3.Cross(up,Vector3.Right()).normalize().scale(-1)
    grip.x=-.42
    Vector3.LerpToRef(shaft,grip.normalize(),hit,shaft)
    shaft.normalize()
  }
  const cross=Vector3.Cross(mix(new Vector3(1,0,-0.18),new Vector3(1,0,-0.45),
    new Vector3(0.57,0.60,-0.64)),shaft).normalize()
  if(up){
    Vector3.LerpToRef(cross,Vector3.Cross(up,shaft),hit,cross)
    cross.normalize()
  }
  const back=Vector3.Cross(shaft,cross)
  const rotation=Quaternion.RotationQuaternionFromAxis(back,shaft,cross)
  // Keep the rig visible if the player looks away mid-stroke.
  contact.z=Math.max(0.24,contact.z)
  if(mining){
    contact.x=Math.max(-.55*contact.z,Math.min(.26*contact.z,contact.x))
    contact.y=Math.max(-.1*contact.z,Math.min(.32*contact.z,contact.y))
  }
  const scale=1-hit*(1-Math.min(1,contact.z/(mining?1.95:1.27)))
  const length=mining ? 1.03 : 0.51
  const head=mix(mining ? new Vector3(0.65,0.36-low,1.48) : new Vector3(0.72,0.09-low,1.17),
    mining ? new Vector3(0.83+0.072*variation,0.77,1.38) : new Vector3(0.77+0.05*variation,0.44,1.12),contact)
  head.addInPlace(back.scale((mining?0.485:0.21)*hit*scale))
  head.addInPlace(shaft.scale(mining?0.132*hit*scale:0))
  head.y+=recoil*(wedged?0.08:hard?0.26:0.09)
  head.z-=recoil*0.16
  return {slide:0.42+lift*0.22-hit*0.23,head,rotation,scale,shaft,handle:head.subtract(shaft.scale(length*scale))}
}
