import { advance, apply } from '../src/rules/road.ts'
import type { Road } from '../src/rules/road.ts'
import { sample } from '../src/rules/bed.ts'
import { tuning as t } from '../src/tuning.ts'
import { player, trace } from './player.ts'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { Scene } from '@babylonjs/core/scene'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'

export function prepare(r: Road, camera: FreeCamera) {
  const kind = location.hash.slice(1)
  if (!kind) return
  const bot = player(r)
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
    return { x,z, volume:r.heaps[0], point,target,offer,inReach, held:r.held, green:r.green, plants:r.plants.filter(p=>p.cuts&&p.z<(location.hash ? 15 : 5.4)),
      buried:r.buried.filter(s=>s.z<14), loose:r.loose, b:r.boulders[0], count:r.paving.length,
      dig:location.hash ? undefined : next(false),ram:location.hash ? undefined : next(true) }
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
