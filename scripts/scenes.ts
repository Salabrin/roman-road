import { advance, apply, plantAt, stoneAt } from '../src/rules/road.ts'
import type { Road } from '../src/rules/road.ts'
import { cells, stride, sample, step } from '../src/rules/bed.ts'
import { tuning as t } from '../src/tuning.ts'
import { player } from './player.ts'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { Scene } from '@babylonjs/core/scene'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'

export function prepare(r: Road, camera: FreeCamera) {
  const kind = location.hash.slice(1)
  if (!kind) return
  const bot = player(r)
  if (kind === 'finish' || kind === 'speed') {
    const end = kind === 'finish' ? t.length : 72
    bot.prepare(0,end)
    bot.pave(0,end,true)
    if (kind === 'speed') {
      while (r.boulders.length) {
        bot.mine()
        advance(r,1600)
      }
      advance(r,5000)
    }
    camera.position.z = kind === 'finish' ? t.length - 9 : 0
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
    const { depth, firmness } = r.bed
    const end = 10.8, max = stride*(1+Math.round(end/step))
    const next = (ram: boolean) => {
      for (let i=0;i<max;i++) {
        if (ram ? firmness[i] === 1 : depth[i] === t.firmDepth) continue
        const p = cells[i]
        const s = r.buried.find(s => Math.abs(s.x-p.x)<0.36 && Math.abs(s.z-p.z)<0.36)
        const a = s || p
        const spots = [{x:Math.min(1.9,a.x+0.53), z:a.z+0.51},
          ...Array.from({length:12},(_,j)=>({x:a.x+0.57*Math.cos(j*Math.PI/6),z:a.z+0.57*Math.sin(j*Math.PI/6)})),p]
        const q = spots.find(q => Math.abs(q.x)<2.39 && q.z>0.02 && !stoneAt(r,q) && plantAt(r,q)<0)
        if (q) return {...q,y:r.bed.heights[sample(q)],p}
      }
    }
    return { x,z, point,target,offer,inReach, held:r.held, green:r.green, plants:r.plants.filter(p=>p.cuts&&p.z<14),
      buried:r.buried.filter(s=>s.z<14), loose:r.loose, b:r.boulders[0], count:r.paving.length,
      dig:next(false),ram:next(true) }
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
