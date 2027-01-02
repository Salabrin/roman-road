import {bulk,type Sweep} from '../rules/clearing.ts'
import { stoneMesh } from './mineral.ts'
import {foliage} from './plants.ts'
import {loadFactor} from '../rules/paving.ts'
import { roots } from './land.ts'
import {stock} from '../rules/masonry.ts'
import { heads, wedge, swing as strike } from './strike.ts'
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { cradle, stoneFace } from './masonry.ts'
import type { Road } from '../rules/road.ts'
import { box, shape, taper } from './shapes.ts'
import { tuning as t } from '../tuning.ts'
import type { Tool } from '../content.ts'

export function hands(camera: FreeCamera, material: StandardMaterial) {
  const grip = new TransformNode('grip', material.getScene())
  // Map one reference composition into the current projection. Only the
  // foreground rig moves. The world retains its vertical FOV and aim ray.
  const frame = new TransformNode('foreground', material.getScene())
  frame.parent = camera
  grip.parent = frame
  const skin = '#dc9666', cuff = '#913f31', wood = '#945731', iron = '#586478', edge = '#ced7da'
  function hand(side: number) {
    const mesh = shape(material,
      box('#ddaa55', 0.018 * side, -0.045, -0.025, 0.13, 0.036, 0.136, 0.43 * side, 0.64),
      box(skin, 0, 0.026, 0, 0.134, 0.13, 0.13, 0.26 * side),
      box('#f5af7a', -0.05 * side, 0.047, -0.052, 0.061, 0.085, 0.052, -0.55 * side))
    mesh.name = 'hand'
    mesh.parent = grip
    return mesh
  }
  const left = hand(-1), right = hand(1)
  const billhook = shape(material,
    box(wood, 0, 0.06, 0, 0.05, 0.4, 0.05),
    box('#634535', 0, 0.21, 0, 0.069, 0.08, 0.065),
    box(iron, -0.005, 0.347, 0, 0.094, 0.22, 0.032),
    box(edge, -0.055, 0.347, 0, 0.02, 2*t.bladeDepth, 0.033),
    box(iron, -0.048, 0.455, 0, 0.18, 0.076, 0.034, 0.16),
    box(edge, -0.134, 0.407, 0, 0.048, 0.11, 0.033, -0.43))
  billhook.name='billhook'
  // Every part, including the cuffs, is in camera space. The two grips
  // interpolate along the same shaft that terminates at the working face.
  const pole = shape(material, box(wood, 0, 0, 0, 0.069, 0.069, 1))
  const disc = (color: string,z: number,d: number,h: number) =>
    taper(color,0,z,0,d,d,h,0,24).transform(Matrix.RotationX(Math.PI/2))
  const rammer = shape(material,
    disc('#7b4229', -t.ramHeight/2, t.ramWidth-0.04, t.ramHeight),
    disc(iron, -0.065, t.ramWidth, 0.13),
    disc('#c88445', -t.ramHeight, t.ramWidth-0.04, 0.04),
    disc('#573629', -t.ramHeight-0.021, 0.31, 0.035),
    box('#573629', 0, 0, -t.ramHeight - 0.02, 0.14, 0.14, 0.07))
  const {pick,hammer}=heads(material)
  const spike=wedge(material)
  const blade = shape(material,
    box(iron, 0, 0, -t.spadeHeight / 2, t.spadeWidth, 0.075, t.spadeHeight),
    box(edge, 0, 0, -0.032, t.spadeWidth, 0.083, 0.064),
    box('#485166', 0, 0.055, -0.39, 0.11, 0.09, 0.32),
    box(edge, 0, 0, -t.spadeHeight, t.spadeWidth, 0.096, 0.04))
  const clod = shape(material, box('#a85a30', 0, 0.13, -0.23, 0.32, 0.2, 0.27, 0.14))
  clod.parent = blade
  clod.renderingGroupId = 1
  const grips = [-1, 1].map(side => shape(material,
    box(skin, 0, 0, 0, 0.16, 0.16, 0.16, side * 0.18),
    box('#f5af7a', -side * 0.06, 0.03, -0.067, 0.08, 0.09, 0.07, -side * 0.5)))
  const sleeves = grips.map(() => shape(material,
    box(cuff, 0, 0, -0.04, 0.134, 0.13, 0.92),
    box('#ddaa55', 0, 0, 0.415, 0.138, 0.137, 0.048)))
  for (const sleeve of sleeves) sleeve.name = 'sleeve'
  const forearm=shape(material,box(cuff,0,0,0,.145,.14,.92))
  forearm.parent=grip
  forearm.renderingGroupId=1
  const load:ReturnType<typeof shape>[]=[]
  let last:number|null=null,step=0
  for (const mesh of [left, right, billhook, pole, blade, pick, hammer, rammer, ...sleeves, ...grips]) {
    mesh.parent = grip
    mesh.renderingGroupId = 1
  }
  function connect(mesh: typeof pole, a: Vector3, b: Vector3) {
    const v = b.subtract(a)
    mesh.scaling.z = v.length()
    mesh.position.copyFrom(Vector3.Lerp(a, b, 0.5))
    mesh.rotation.set(-Math.asin(v.y / mesh.scaling.z), Math.atan2(v.x, v.z), 0)
  }
  const ease = (x: number) => x * x * (3 - 2 * x)
  return (tool: Tool|'hammer', road: Road, distance:number, angle:number, ready: number, swing: number, action?: { plan?:Sweep, wedge?:{driving:boolean,across:boolean}, contact?: Vector3, glance?: boolean, wedged?:boolean,variation:number, age: number, distance: number, holdMs?: number, hard?: boolean }, raising?: number) => {
    frame.scaling.set(0.78 * camera.getEngine().getAspectRatio(camera) / (16 / 9), 0.72, 1)
    const bare = tool === 'hands'
    const digging = tool === 'spade'
    const mining = tool === 'pick'
    const low = (1 - ready) * t.lowPose * 0.31
    const splitting=tool==='hammer'
    const long = digging || mining || splitting || tool === 'rammer'
    // A paused first blow leaves the iron in the seam. During the second
    // blow the stone can already be gone, so retain that blow's contact.
    const blow=action?.wedge
    const seated=!blow&&road.block.crack?stock(road):undefined
    spike.setEnabled(!!seated||!!blow)
    spike.isPickable=!!seated
    if(seated){
      const p=seated.seam
      spike.position.set(p.x,p.y+.131,p.z)
      spike.rotation.y=seated.piece?Math.PI/2:0
    }
    hammer.setEnabled(splitting)
    pick.setEnabled(mining)
    billhook.setEnabled(tool === 'billhook')
    pole.setEnabled(long)
    blade.setEnabled(digging)
    clod.setEnabled(digging && !!action && !action.glance && action.age >= t.digContactMs && action.age < t.castMs)
    rammer.setEnabled(tool === 'rammer')
    left.setEnabled(!long)
    right.setEnabled(!long)
    for (const part of [...sleeves, ...grips]) part.setEnabled(long)
    const bundle=road.armful.length
    forearm.setEnabled(!!bundle)
    const poles=road.line.poles
    const held=poles?-1000-poles:bundle?-1-bundle:road.block.carried?-1:road.held
    const slab=held!==null && road.slabs.get(held)
    const blockHeight=held===null?0:road.raw.get(held)?.height??0
    const longBlock=blockHeight>t.layersMax*t.bedRise
    const bearing=slab?angle+camera.rotation.y:0
    const n=bundle||poles?1:road.stack.length
    const depth=slab ? 1.52+.26*(n-1) : poles?1.96:held===-1?1.92:longBlock||bundle?1.85:1.74
    const bottom=slab?-.59-(n-1)*.155:poles?-.52:bundle?-.58:-.67
    if(last!==held){
      last=held
      for(const part of load) part.dispose()
      load.length=0
      const ids=poles?Array(poles).fill(-3):bundle?Array(bundle).fill(-2):road.block.carried?[-1]:road.stack
      for(const [j,id] of ids.entries()){
        const a=road.armful[j]
        const mesh=id===-3?shape(material,box('#aa6d3d',0,0,0,2.9,.085,.085),
          box('#fff1c5',1.36,0,0,.17,.09,.09),box('#a73425',-1.36,0,0,.17,.09,.09)):
          id===-2?shape(material,...(a.roots?roots():[foliage(a.kind,a.wood!,a.pivot)])):
          id===-1?shape(material,...cradle()):stoneMesh(material,stoneFace(road,id))
        mesh.metadata={carried:id===-3?'pole'+j:id===-2?'brush'+a.id:id===-1?'bench':'stone'+id}
        mesh.parent=grip
        mesh.renderingGroupId=1
        load.push(mesh)
      }
    }
    const carried=load.length>0
    if(carried){
      // Retain metre dimensions. The larger loads sit farther down the
      // sight line, with the hands braced under the bottom stone.
      frame.scaling.setAll(1)
      const tilt=Quaternion.RotationAxis(Vector3.Right(),-0.32)
      let weight=0
      load.forEach((mesh,i)=>{
        mesh.rotationQuaternion=tilt.multiply(Quaternion.RotationAxis(Vector3.Up(),i===n-1?-bearing:i*0.15))
        if(longBlock)mesh.rotationQuaternion=tilt.multiply(Quaternion.RotationAxis(Vector3.Forward(),-Math.PI/2))
        if(poles){
          mesh.position.set(0,bottom+(i%4)*.087,depth+Math.floor(i/4)*.09)
          return
        }
        if(bundle){
          const piece=road.armful[i]
          const slot=weight
          weight+=bulk(piece)
          // Lay the real cut face across the left forearm. Align each
          // piece by its own growth direction, with tips fanning out.
          const axis=Vector3.Zero()
          if(piece.wood&&piece.pivot)for(const {b} of piece.wood)
            axis.addInPlace(new Vector3(b.x-piece.pivot.x,b.y-piece.pivot.y,b.z-piece.pivot.z))
          else axis.y=1
          axis.normalize()
          const unit=new Vector3(-1,.23+.065*slot,.16+.38*Math.sin(i*3.6)).normalize()
          mesh.rotationQuaternion=Quaternion.RotationAxis(Vector3.Cross(axis,unit).normalize(),
            Math.acos(Math.min(1,Math.max(-1,Vector3.Dot(axis,unit)))))
          mesh.position.set(-.25+.05*Math.sin(i*7),-.52+.046*Math.floor(slot/2),1.28-(slot%2)*.085)
          return
        }
        const rise=i*t.bedRise
        mesh.position.set(0,held===-1?-.76:bottom+rise*Math.cos(0.32),depth-rise*Math.sin(0.32))
      })
    }
    pole.scaling.x=pole.scaling.y=1
    if(mining || splitting){
      grip.position.setAll(0)
      // The point is in world space. Express it in the same reference
      // projection as the hands, including a moving camera during windup.
      const view=camera.getViewMatrix()
      const local=(p:Vector3)=>Vector3.TransformCoordinates(p,view).divide(frame.scaling)
      const age=action?.age??0
      const ramp=(u:number)=>ease(Math.max(0,Math.min(1,u)))
      let reach=0
      if(blow&&action?.contact){
        const drive=age-t.hammerContactMs
        const cap=blow.driving?.131-.070*ramp(drive/55):.174-.043*ramp(drive/45)
        spike.position.copyFrom(action.contact)
        spike.position.y+=cap
        spike.rotation.y=blow.across?Math.PI/2:0
        // The spare hand seats the iron and clears before impact. On
        // recoil it lifts the iron clear and brings it back to the grip.
        const travel=blow.driving?ramp((drive-97)/107):1-ramp(age/133)
        reach=blow.driving?ramp((drive-43)/54):1-ramp((age-133)/72)
        const palm=Vector3.TransformCoordinates(new Vector3(-.36,-.25,.92).multiply(frame.scaling),camera.getWorldMatrix())
        Vector3.LerpToRef(spike.position,palm,travel,spike.position)
        spike.position.y+=.18*Math.sin(Math.PI*travel)
      }
      const target=blow?local(spike.position):action?.contact?local(action.contact):new Vector3(0,0,2)
      const up=blow?Vector3.TransformNormal(Vector3.Up(),view).divide(frame.scaling).normalize():undefined
      const {head,rotation,scale,shaft,handle,slide}=strike(mining,action?.age??0,target,low,action?.variation??0,!!action?.wedged,!!action?.glance,up)
      const iron=mining?pick:hammer
      iron.position.copyFrom(head)
      iron.rotationQuaternion=rotation
      iron.scaling.setAll(scale)
      connect(pole,handle.subtract(shaft.scale(0.13*scale)),head)
      pole.scaling.x=pole.scaling.y=scale
      grips[1].position.copyFrom(handle)
      grips[0].position.copyFrom(Vector3.Lerp(handle,head,slide))
      if(blow)grips[0].position.copyFrom(Vector3.Lerp(new Vector3(-.46,-.6,.74),
        local(spike.position).add(new Vector3(-.081,-.09,0)),reach))
      grips[0].setEnabled(mining||reach>0)
      sleeves[0].setEnabled(mining||reach>0)
      connect(sleeves[0],new Vector3(-0.44,-0.66,0.56),grips[0].position)
      connect(sleeves[1],new Vector3(0.58,-0.62,0.50),handle)
      for(const hand of grips) hand.scaling.setAll(scale)
      return
    }
    for(const hand of grips) hand.scaling.setAll(1)
    if (long) {
      grip.position.set(0, -low, 0)
      const head = digging ? blade : rammer
      const rest = new Vector3(0.75, -0.25, 1.84)
      const tip = rest.clone()
      const handle = new Vector3(0.46, -0.31, 0.72)
      const raised = new Vector3(0.46, 0.64, 1.92)
      let tilt = 0.58
      if (raising !== undefined) {
        tip.copyFrom(Vector3.Lerp(rest, raised, ease(Math.min(1, Math.max(0,raising-24) / t.liftMs))))
        handle.y += 0.34 * (tip.y - rest.y)
      } else if (action) {
        const { age } = action
        const distance = Math.max(1.45, action.distance)
        const contact = new Vector3(0, 0, distance)
        if (digging) {
          // Drive along the sight line. Pivot the shaft around the buried
          // blade, then lift the loaded blade and flick the soil clear.
          const lever = new Vector3(0.05, 0.07, distance - 0.12)
          const loaded = new Vector3(-0.36, 0.53, 1.53)
          const wind=73+action.variation*10
          const liftBack=ease(Math.max(0,Math.min(1,(age-23)/(wind-23))))
          const drive=Math.min(1,Math.max(0,(age-wind)/(t.digContactMs-wind)))**2.3
          const raised=rest.add(new Vector3(0.04*action.variation,0.37,-0.25).scale(liftBack))
          const pry = ease(Math.max(0, Math.min(1, (age - t.digContactMs-38) / (t.leverMs - t.digContactMs-38))))
          const lift = ease(Math.max(0, Math.min(1, (age - t.leverMs) / (t.castMs - t.leverMs))))
          const back = ease(Math.max(0, (age - t.castMs) / (t.strokeMs - t.castMs)))
          tip.copyFrom(Vector3.Lerp(raised, contact, drive))
          tip.copyFrom(Vector3.Lerp(tip, lever, pry))
          tip.copyFrom(Vector3.Lerp(tip, loaded, lift))
          tip.copyFrom(Vector3.Lerp(tip, rest, back))
          handle.y += (0.42 * drive - 0.56 * pry + 0.24 * lift) * (1 - back)
          handle.x -= 0.21 * pry * (1 - back)
          if (action.glance && age >= t.digContactMs) {
            const recoil = Math.sin(Math.PI * Math.max(0, (age - t.digContactMs-40) / (t.strokeMs - t.digContactMs-40)))
            tip.copyFrom(Vector3.Lerp(contact, rest, Math.max(0, (age - t.digContactMs-40) / (t.strokeMs - t.digContactMs-40))))
            tip.x += recoil * 0.66
            tip.y += recoil * 0.38
          }
          tilt += (0.28 * drive - 0.82 * pry) * (1 - back)
        } else {
          const strike = action.hard ? t.fastStrikeMs : t.strikeMs
          const beat = action.hard ? t.fastBeatMs : t.ramBeatMs
          const height = Math.min(1, (action.holdMs ?? 0) / t.liftMs)
          raised.x+=action.variation*0.068
          const start = Vector3.Lerp(rest, raised, ease(height))
          const rise = 0.46 * strike * (1 - height)
          if (age < rise) tip.copyFrom(Vector3.Lerp(start, raised, ease(age / rise)))
          else if (age <= strike) tip.copyFrom(Vector3.Lerp(raised, contact, ((age - rise) / (strike - rise)) ** (2.3+0.2*action.variation)))
          else {
            const rebound=Math.max(0,(age-strike-46)/(beat-strike-46))
            tip.copyFrom(Vector3.Lerp(contact,rest,ease(rebound)))
            tip.y+=(action.glance?0.39:0.15)*Math.sin(Math.PI*rebound)
          }
          handle.y += 0.34 * (tip.y - rest.y)
        }
        handle.x -= 0.07 * (1 - tip.x / rest.x)
      }
      const scale = 0.62 + 0.38 * Math.max(0,1-tip.x/rest.x)
      rammer.scaling.set(scale,scale,1)
      const axis = tip.subtract(handle)
      const end = handle.subtract(axis.normalizeToNew().scale(0.08))
      connect(pole, end, tip.subtract(axis.normalizeToNew().scale(digging ? 0.32 : 0.2)))
      head.position.copyFrom(tip)
      head.rotation.copyFrom(pole.rotation)
      if (digging) {
        // Angle the blade below the shaft, keeping the socket on its end.
        const socket = axis.normalizeToNew().scale(0.39)
        head.rotation.x += tilt
        const dir = new Vector3(Math.sin(head.rotation.y) * Math.cos(head.rotation.x),
          -Math.sin(head.rotation.x), Math.cos(head.rotation.y) * Math.cos(head.rotation.x))
        head.position.addInPlace(dir.scale(0.39).subtract(socket))
      }
      grips[1].position.copyFrom(handle)
      grips[0].position.copyFrom(Vector3.Lerp(handle, tip, 0.4))
      connect(sleeves[0], new Vector3(-0.45, -0.66, 0.56), grips[0].position)
      connect(sleeves[1], new Vector3(0.51, -0.59, 0.5), grips[1].position)
      return
    }
    const base=road.slabs.get(road.stack[0])
    const rotation=n===1?bearing:0
    const dx = longBlock?blockHeight*.37:bundle?0.17:held===-1?t.sleeperOffset:base?Math.max(...base.vertices.map(p=>Math.abs(p.x*Math.cos(rotation)-p.z*Math.sin(rotation)))):held!==null?0.29:0.71
    const y=held===-1?-.70:carried?bottom-0.035:-0.36
    const z=held===-1?1.59:carried?depth-0.14:0.80
    left.position.set(-dx,y,z)
    right.position.set(bare ? dx : 0.74,y,z)
    if(bundle){
      left.position.set(-.34,-.46,1.39)
      right.position.set(.59,-.41,.95)
    }
    if(road.dragging){
      const tree=material.getScene().meshes.find(m=>m.metadata?.kind==='brush'&&m.metadata.index===road.dragging!.id)
      if(tree){
        const handle=Vector3.TransformCoordinates(tree.position,camera.getViewMatrix()).divide(frame.scaling)
        if(handle.z>.24&&Math.abs(handle.x)<handle.z*1.5)left.position.copyFrom(handle)
        else left.position.set(-.48,-.6,.53)
      }
    }
    if (!bare) {
      const age=action?.age??0
      const wind=t.hookContactMs*(.63+.05*(action?.variation??0))
      const reach=ease(Math.max(0,Math.min(1,(age-26)/(wind-26))))
      const slice=Math.max(0,Math.min(1,(age-wind)/(t.hookContactMs-wind)))**2.4
      const back=ease(Math.max(0,(age-t.hookContactMs-46)/(t.hookMs-t.hookContactMs-46)))
      const extend=reach*(1-back),pull=slice*(1-back)
      left.position.addInPlace(new Vector3(.1,.18,.29).scale(extend))
      // Let the wrist roll off stone after the short contact stop.
      const deflect=action?.glance?Math.sin(back*Math.PI):0
      right.position.y+=0.19*deflect
      right.position.addInPlace(new Vector3(-0.15*extend-0.45*pull,0.23*extend,0.85*extend-0.46*pull))
      billhook.rotationQuaternion=null
      billhook.scaling.setAll(1.04)
      billhook.rotation.set(0.41+0.38*extend,-0.2,0.035+0.28*extend+0.96*pull-0.36*deflect)
      if(action?.plan){
        const {centre,angle}=action.plan
        const start=t.hookContactMs-t.hookSweepMs/2,end=start+t.hookSweepMs
        const blend=ease(Math.max(0,Math.min(1,age/start,(t.hookMs-age)/(t.hookMs-end))))
        const across=t.sliceRadius*(1-2*ease(Math.min(1,Math.max(0,(age-start)/t.hookSweepMs))))
        // Carry the entire sharpened edge across the rules rectangle.
        // Undo the foreground scale, including the narrow-screen fit.
        const view=camera.getViewMatrix(),dx=Math.sin(angle),dz=Math.cos(angle)
        const contact=new Vector3(centre.x+dz*across,centre.y,centre.z-dx*across)
        const edge=Vector3.TransformCoordinates(contact,view).divide(frame.scaling)
        const shaft=Vector3.TransformNormal(new Vector3(dx,0,dz),view).divide(frame.scaling)
        const length=shaft.length()
        shaft.normalize()
        const side=Vector3.TransformNormal(new Vector3(dz,0,-dx),view).divide(frame.scaling).normalize()
        side.subtractInPlace(shaft.scale(Vector3.Dot(side,shaft))).normalize()
        const q=Quaternion.RotationQuaternionFromAxis(side,shaft,Vector3.Cross(side,shaft))
        const handle=edge.subtract(shaft.scale(.347*length)).add(side.scale(.055))
        Vector3.LerpToRef(right.position,handle,blend,right.position)
        billhook.rotationQuaternion=Quaternion.Slerp(Quaternion.FromEulerVector(billhook.rotation),q,blend)
        billhook.scaling.y+=blend*(length-1.04)
        billhook.scaling.x-=blend*.04
      }else if(action?.contact && pull){
        const target=Vector3.TransformCoordinates(action.contact,camera.getViewMatrix()).divide(frame.scaling)
        const {x,y,z}=billhook.rotation
        const blade=new Vector3(-.058,.36,0).applyRotationQuaternion(Quaternion.RotationYawPitchRoll(y,x,z))
        if(target.z>0 && Math.abs(target.x)<.7)right.position.copyFrom(Vector3.Lerp(right.position,target.subtract(blade),pull))
      }
      billhook.position.copyFrom(right.position)
    }
    for(const arm of sleeves) arm.setEnabled(true)
    const elbow=bundle?new Vector3(-.49,-.62,1.06):left.position
    connect(sleeves[0],new Vector3(-0.53,-0.76,0.45),elbow)
    if(bundle)connect(forearm,elbow,left.position)
    connect(sleeves[1],new Vector3(0.53,-0.76,0.45),right.position)
    const weight=1-loadFactor(road)
    step+=distance*8
    if(action?.plan||road.dragging){grip.position.setAll(0);return}
    grip.position.set(-swing*0.045,-swing*(carried?0.18:0.09)-low*(bare && held!==null?0.16:0.47),swing*0.18)
    if(distance>0&&weight){
      grip.position.x+=.048*weight*Math.sin(step)
      grip.position.y-=.10*weight*Math.abs(Math.cos(step))
    }
  }
}

export function swingAt(age: number) {
  return Math.sin(Math.PI * Math.min(Math.max(0,age-22) / (t.swingMs-22), 1)**0.74)
}
