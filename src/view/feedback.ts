import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Road } from '../rules/road.ts'
import { surfaceHeight } from './surface.ts'
import { pavedAt, type fit } from '../rules/paving.ts'
import { inside, sample } from '../rules/bed.ts'
import { tuning as t } from '../tuning.ts'
import { box, shape } from './shapes.ts'

export function cues(plain: StandardMaterial, road: Road) {
  // These stand-ins use baked vertex colours. Keep the original values
  // intact so the end of a highlight cannot leave a tint on the ground.
  const originals = new WeakMap<Mesh, Float32Array>()
  function tint(mesh: Mesh, strength: number) {
    if (mesh.isDisposed()) return
    let base = originals.get(mesh)
    if (!base) {
      base = new Float32Array(mesh.getVerticesData('color')!)
      originals.set(mesh, base)
    }
    const colors = mesh.getVerticesData('color')!
    for (let i = 0; i < colors.length; i += 4) {
      const light = strength
      colors[i] = base[i] + 0.96 * light
      colors[i + 1] = base[i + 1] + 0.68 * light
      colors[i + 2] = base[i + 2] + 0.24 * light
    }
    mesh.setVerticesData('color', colors, true)
    if (!strength) originals.delete(mesh)
  }
  const mark = shape(plain,
    ...[-1, 1].flatMap(side => [
      box('#ffde76', side * 0.162, 0, 0, 0.026, 0.014, 0.13),
      box('#ffde76', 0, 0, side * 0.162, 0.13, 0.014, 0.026),
    ]))
  const offsets = mark.getVerticesData('position')!
  const projected = new Float32Array(offsets.length)
  mark.setVerticesData('position', projected, true)
  function project(point: Vector3) {
    for (let i = 0; i < projected.length; i += 3) {
      const x = point.x + offsets[i]
      const z = point.z + offsets[i + 2]
      projected[i] = x
      projected[i + 1] = surfaceHeight(road, x, z) + 0.024 + offsets[i + 1]
      projected[i + 2] = z
    }
    mark.updateVerticesData('position', projected, true)
  }
  let last: Mesh | undefined
  // Refusals move only the stand-ins. Restore a jumping stone before
  // reading its next physics pose, including on a sleeping pile.
  let bump: { mesh: Mesh, start: number, lift: number, tilt: number } | undefined
  function restore() {
    if (!bump) return
    bump.mesh.position.y -= bump.lift
    bump.mesh.rotation.z = bump.tilt
    bump.lift = 0
  }
  function knock(mesh: Mesh, start: number) {
    restore()
    bump = { mesh, start, lift: 0, tilt: mesh.rotation.z }
  }

  // Two narrow ribbons with identical projected footprints. Depth testing
  // against a steep cut must not make a valid solid line appear broken.
  function outline(valid: boolean) {
    const pieces = []
    const color = valid ? '#29e4a0' : '#fa683b'
    const n = 48
    for (let i = 0; i < n; i++) if (valid || i % 6 < 4) {
      const u = (i + 0.5) / n - 0.5
      for (const side of [-1, 1]) {
        pieces.push(box(color, u*t.paverWidth, 0, side*t.paverLength/2, t.paverWidth/n, 0.012, 0.043))
        pieces.push(box(color, side*t.paverWidth/2, 0, u*t.paverLength, 0.043, 0.012, t.paverLength/n))
      }
    }
    const mesh = shape(plain, ...pieces)
    mesh.renderingGroupId = 1
    const offsets = mesh.getVerticesData('position')!
    const xyz = new Float32Array(offsets.length)
    mesh.setVerticesData('position', xyz, true)
    return (where?: ReturnType<typeof fit>) => {
      mesh.setEnabled(!!where)
      if (!where) return
      for (let i=0;i<xyz.length;i+=3) {
        const x = xyz[i] = where.x + offsets[i], z = xyz[i+2] = where.z + offsets[i+2]
        // Sample inside the footprint, even when the stroke straddles
        // the lip of the excavated road at a flush edge.
        const sx = where.x + Math.max(-t.paverWidth/2+0.001,Math.min(t.paverWidth/2-0.001,offsets[i]))
        const sz = where.z + Math.max(-t.paverLength/2+0.001,Math.min(t.paverLength/2-0.001,offsets[i+2]))
        xyz[i+1] = surfaceHeight(road,sx,sz) + 0.03 + offsets[i+1]
      }
      mesh.updateVerticesData('position',xyz,true)
    }
  }
  const solid = outline(true), dashed = outline(false)
  // A dashed perimeter alone cannot identify a single high spot.
  // Only the failing samples returned by the rules get orange marks.
  const dots=shape(plain,...Array.from({length:64},()=>box('#ff8c44',0,0,0,0.039,0.01,0.039)))
  dots.renderingGroupId=1
  const local=dots.getVerticesData('position')!
  const vertices=new Float32Array(local.length)
  dots.setVerticesData('position',vertices,true)
  function showBlockers(offer?:ReturnType<typeof fit>){
    const rejected=offer?.blockers
    dots.setEnabled(!!rejected?.length)
    if(!rejected?.length) return
    const size=local.length/64
    for(let i=0;i<64;i++){
      const p=rejected[Math.floor(i*rejected.length/64)]
      const y=surfaceHeight(road,p.x,p.z)+0.026
      for(let j=i*size;j<(i+1)*size;j+=3){
        vertices[j]=p.x+local[j]
        vertices[j+1]=y+local[j+1]
        vertices[j+2]=p.z+local[j+2]
      }
    }
    dots.updateVerticesData('position',vertices,true)
  }
  const tracks: Mesh[] = []
  let foot = 1, lastStep: Vector3 | undefined
  function step(at: Vector3, yaw: number) {
    if (lastStep && Math.hypot(at.x-lastStep.x, at.z-lastStep.z) < 0.54) return
    lastStep = at.clone()
    foot *= -1
    const x = at.x + foot*0.1*Math.cos(yaw), z = at.z - foot*0.1*Math.sin(yaw)
    if (!inside({x,z}) || pavedAt(road,{x,z})) return
    const i = sample({x,z})
    if (road.bed.firmness[i] === 1) return
    const ink = road.bed.depth[i] === t.firmDepth ? '#ba975c' : '#60351e'
    const print = shape(plain, box(ink,0,0,0.05,0.108,0.009,0.14), box(ink,0,0,-0.08,0.083,0.009,0.085))
    print.position.set(x,surfaceHeight(road,x,z)+0.012,z)
    print.rotation.y = yaw
    tracks.push(print)
    if (tracks.length > 16) tracks.shift()!.dispose()
  }
  function update(now: number, focus?: Mesh, point?: Vector3, offer?: ReturnType<typeof fit>) {
    showBlockers(offer)
    solid(offer?.reason ? undefined : offer)
    dashed(offer?.reason ? offer : undefined)
    for (const mesh of tracks.slice()) {
      const {x,y,z} = mesh.position
      if (Math.abs(surfaceHeight(road,x,z)+0.012-y)>0.001 || pavedAt(road,mesh.position)) {
        mesh.dispose()
        tracks.splice(tracks.indexOf(mesh),1)
      }
    }
    if (bump) {
      const p = (now - bump.start) / t.refusalMs
      if (p >= 1 || bump.mesh.isDisposed()) bump = undefined
      else if (bump.mesh.metadata.kind === 'clump' || bump.mesh.metadata.kind === 'exposed')
        bump.mesh.rotation.z = bump.tilt + (bump.mesh.metadata.kind === 'clump' ? 0.49 : 0.15) * Math.sin(5 * Math.PI * p) * (1 - p)
      else {
        bump.lift = 0.24 * Math.sin(Math.PI * p)
        bump.mesh.position.y += bump.lift
      }
    }
    if (last !== focus) {
      if (last) tint(last, 0)
      if (focus) tint(focus, focus.metadata?.kind === 'boulder' ? 0.34 : focus.metadata?.kind === 'loose' ? 0.21 : 0.72)
      last = focus
    }
    mark.setEnabled(!!point)
    if (point) project(point)
  }
  return { update, restore, knock, step }
}
