import { advance, apply } from '../src/rules/road.ts'
import type { Road } from '../src/rules/road.ts'
import { launch, cover, soilIndex, points } from '../src/rules/soil.ts'
import { covered } from '../src/rules/paving.ts'
import { sample, patch } from '../src/rules/bed.ts'
import { tuning as t } from '../src/tuning.ts'
import { player, trace } from './player.ts'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { Scene } from '@babylonjs/core/scene'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'

export function prepare(r: Road, camera: FreeCamera) {
  const kind = location.hash.slice(1)
  if (!kind) return
  const bot = player(r)
  if(kind==='glance'){
    bot.prepare(0,3.6)
    const a=r.loose[0]
    const point={x:1.3,z:1.5}
    if(!apply(r,{tool:'hands',target:'loose',id:a.id}) ||
       !apply(r,{tool:'hands',target:'toss',from:point,point:{...point,y:-t.firmDepth}})) throw Error('Missing stone')
    advance(r,2000)
  }
  if(kind==='bump' || kind==='hollow'){
    bot.prepare(0,5.4)
    bot.clear(10)
    const x=kind==='bump'?0.66:0, z=kind==='bump'?5.17:5.83
    if(!apply(r,{tool:'spade',point:{x,z},from:{x,z:z+1},timeMs:r.ready.spade})) throw Error('No cut')
    advance(r,1000)
    if(kind==='bump') {
      if(!apply(r,{tool:'hands',target:'loose',id:r.loose[0].id})) throw Error('No stone')
    }
    camera.position.set(0,t.eye,1.46)
    camera.rotation.x=kind==='bump'?0.31:1.05
  }
  if(['mound','thirty','near','far'].includes(kind)) {
    bot.clear(t.length)
    const bank=kind==='mound' || kind==='thirty'
    const dx=bank?1:0, dz=bank?0:kind==='near'?-1:1
    const x=bank?1:0, z=bank?8:kind==='near'?0.4:t.length-0.4
    for(let i=0;i<(kind==='thirty'?30:10);i++){
      launch(r,{x:x-dx,z:z-dz},{x,z},0.1)
      advance(r,750)
    }
    console.log('Landings',r.soil.landed)
    if(bank) {
      camera.position.set(3.85,t.eye,3.8)
      camera.rotation.set(0.24,0,0)
    } else {
      camera.position.set(0,t.eye,z-dz*1.25)
      camera.rotation.set(0.46,dz===1?0:Math.PI,0)
    }
  }
  if (kind === 'dig-speed') {
    bot.clear(t.length)
    camera.position.z = -0.45
    camera.rotation.x = 1.12
  }
  if (kind === 'ground') {
    bot.clear(10)
    bot.prepare(6.3,9.9,false)
    let timeMs = r.ready.spade
    const cut = (x:number,z:number) => {
      apply(r,{tool:'spade',from:{x,z:z-1},point:{x,z},timeMs})
      advance(r,t.strokeMs)
      timeMs += t.strokeMs
    }
    const stamp = (x:number,z:number) => {
      apply(r,{tool:'rammer',point:{x,z},holdMs:(r.green+0.1)*t.meterMs,timeMs})
      timeMs += t.fastBeatMs
    }
    cut(-1.28,1.1)
    for(const [x,z] of [[0.82,1],[1.12,1.04],[1.05,1.38]]) cut(x,z)
    for (const x of [0.75,1.08,1.41]) for(const z of [3.1,3.44,3.78]) {
      cut(x,z)
      cut(x,z)
    }
    const s = r.buried[0]
    cut(s.x,s.z)
    for(const dx of [-0.4,0.4]) cut(s.x+dx,s.z)
    console.log('Exposure',s.exposure)
    stamp(0,6.63)
    stamp(0.45,9.19)
    // Show the lip on the sunward side without the earlier casts over it.
    bot.prepare(18,21.6,false)
    timeMs=r.ready.rammer
    stamp(0.42,18.28)
    stamp(-1.26,7.42)
    for (const [x,z] of [[0.6,7.2],[1.45,7.24],[0.78,7.93],[1.56,8.08]]) stamp(x,z)
  }
  if (kind === 'finish' || kind === 'speed') {
    const end = t.length
    bot.prepare(0,end)
    bot.pave(0,end,true)
    if (kind === 'speed') {
      while (r.boulders.length) {
        bot.mine()
        advance(r,1600)
      }
      advance(r,5000)
    }
    camera.position.z = kind === 'finish' ? t.length - 9 : 0.3
  }
  if (kind === 'free') {
    bot.prepare(0,9)
    for (const [x,z] of [[-1.54,0.91],[0.08,1.01],[1.53,0.86],[0.4,3.24],[-1.14,3.18],[1.17,5.78]])
      bot.lay({x,z})
    camera.position.z = -1.24
    camera.rotation.x = 0.64
  }
  if (kind === 'outline') {
    bot.prepare(0,5.4)
    bot.prepare(5.4,9,false)
    bot.lay({x:-1.6,z:0.9})
    bot.mine()
    apply(r,{tool:'hands',target:'loose',id:r.loose.at(-1)!.id})
    const p = { x: 1.6, z: 2.7 }
    apply(r,{tool:'hands',target:'toss',from:p,point:{...p,y:-t.firmDepth}})
    advance(r,2400)
    bot.mine()
    apply(r,{tool:'hands',target:'loose',id:r.loose.at(-1)!.id})
  }
}

export function observe(r: Road, camera: FreeCamera, scene: Scene, aim: () => any) {
  Object.assign(window, { readGame() {
    const { point,target,offer,inReach } = aim()
    const { x,z } = camera.position
    const next = (ram: boolean) => {
      const p = trace(r,0,3.6,ram)
      if (p) return {...p,y:r.bed.heights[sample(p)]}
    }
    let dirty: {x:number,z:number,y:number,depth:number} | undefined
    let bump=0
    if(location.hash==='#bump') patch(r.paving[0]??offer??{x:0,z:2.7},0.8,0.9,(_,q)=>{bump=Math.max(bump,cover(r,q))})
    const soiled = r.paving.filter(p=>covered(r,p))
    for (const a of soiled) patch(a,t.paverWidth/2,t.paverLength/2,(_,q)=>{
      const depth=cover(r,q)
      if (depth && (!dirty || depth>dirty.depth)) dirty={...q,y:r.soil.base[soilIndex(q)]+depth,depth}
    })
    return { x,z, eye:camera.position.y, bump, volume:r.soil.landed, dirty, soiled:soiled.length, flights:r.soil.flights, point,target,offer,inReach, held:r.held, green:r.green, plants:r.plants.filter(p=>p.cuts&&p.z<(location.hash ? 15 : 5.4)),
      buried:r.buried.filter(s=>s.z<14), loose:r.loose, b:r.boulders[0], count:r.paving.length,
      dig:location.hash ? undefined : next(false),ram:location.hash ? undefined : next(true) }
  }, bank() {
    let mass=0, moment=0
    let peak={x:0,z:0,y:0}
    r.soil.depth.forEach((depth,i)=>{
      if(!depth) return
      const {x,z}=points[i]
      if(x<t.width/2) return
      mass+=depth
      moment+=depth*z
      if(z<3.75 && x<=5.35 && depth>peak.y) peak={x,z,y:depth}
    })
    return {center:moment/mass,peak}
  }, bounds() {
    const bounds = []
    for (const mesh of scene.meshes) {
      if (!mesh.isEnabled() || mesh.renderingGroupId !== 1 || mesh.getTotalVertices()>500) continue
      const vertices = mesh.getVerticesData('position')!
      // Sleeves lead out of frame, check hands, cuffs and all held parts.
      if (mesh.name === "sleeve") continue
      const m = mesh.getWorldMatrix().multiply(scene.getTransformMatrix())
      let edge = 0
      for (let i=0;i<vertices.length;i+=3) {
        if (mesh.name === "hand" && i < 72) continue // forearm
        const v = Vector3.TransformCoordinates(Vector3.FromArray(vertices,i),m)
        edge = Math.max(edge,Math.abs(v.x),Math.abs(v.y))
      }
      if (edge>=1) bounds.push([mesh.uniqueId, vertices.length, +edge.toFixed(3)])
    }
    return bounds
  } })
}
