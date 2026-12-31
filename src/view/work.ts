import type { Road } from '../rules/road.ts'
import type { Point } from '../rules/bed.ts'
import { surfaceHeight } from './surface.ts'
import { pavedAt } from '../rules/paving.ts'
import { heapScale, heapZ } from '../rules/bed.ts'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { tuning as t } from '../tuning.ts'
import { box, crumb, shape, taper } from './shapes.ts'

const fraction = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => x * x * (3 - 2 * x)

export function earth(material: StandardMaterial, camera: FreeCamera, road: Road) {
  // All the little clods of each colour share one geometry buffer.
  const crumbs = ['#9a5733','#814329'].map(color => shape(material,crumb(color)))
  for (const mesh of crumbs) mesh.setEnabled(false)
  const heaps = new Map<number, Mesh>()
  const flights: { start: number, duration: number, bits: Mesh[], update: (p: number) => void }[] = []
  function heap(index: number) {
    let mesh = heaps.get(index)
    if (!mesh) {
      const w = t.heapWidth, h = t.heapHeight
      mesh = shape(material,
        taper('#99502c', 0, h * 0.23, 0, w, w * 0.64, h * 0.46),
        taper('#b26336', -0.04, h * 0.63, 0, w * 0.68, w * 0.24, h * 0.4),
        taper('#c47a45', -0.06, h * 0.88, 0.04, w * 0.3, w * 0.11, h * 0.2),
        taper('#a7552b', w * 0.21, h * 0.21, w * 0.19, w * 0.51, w * 0.19, h * 0.42))
      mesh.position.set(t.heapX, 0, heapZ(index))
      mesh.scaling.setAll(0)
      heaps.set(index, mesh)
    }
    return mesh
  }
  function toss(start: number, index: number, volume: number, amount: number) {
    const pile = heap(index)
    const capacity = t.digWidth * t.digLength * t.bite
    const scale = heapScale(volume)
    let from: Vector3 | undefined
    const size = t.clodSize * Math.min(1, Math.cbrt(amount / capacity))
    const bits = Array.from({ length: t.clods }, (_, i) =>
      shape(material, box(i % 2 ? '#82412a' : '#b56632', 0, 0, 0, size, size, size)))
    flights.push({ start: start + t.castMs, duration: t.throwMs, bits, update(p) {
      if (p > 0) from ??= Vector3.TransformCoordinates(new Vector3(-0.32, 0.55, 1.45), camera.getWorldMatrix())
      const origin = from ?? camera.position
      bits.forEach((bit, i) => {
        const u = fraction(p * (1 + 0.18 * i / bits.length))
        const z = pile.position.z + t.heapWidth * scale * 0.09 * Math.sin(i * 5)
        bit.setEnabled(p > 0)
        bit.position.set(origin.x + (t.heapX - origin.x) * u,
          origin.y * (1 - u) + t.heapHeight * scale * u + 4 * u * (1 - u) * t.throwHeight * (1 + i * 0.04),
          origin.z + (z - origin.z) * u)
        bit.rotation.set(i + 5 * u, 6 * u, i)
        bit.scaling.setAll((i === 0 ? 1.65 : 0.79) * (1 - smooth(fraction((u - 0.96) / 0.04))))
      })
      if (p === 1) pile.scaling.setAll(Math.max(scale, pile.scaling.y))
    } })
  }
  // Cosmetic debris reuses a bounded set of meshes. Each lump follows
  // an arc, rolls along the drawn soil, and remembers its resting height.
  const clods: { mesh: Mesh, start: number, move: (age: number) => boolean }[] = []
  function scatter(start: number, point: Point, seed: number) {
    const draw = () => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0
      return seed/4294967296
    }
    const y = surfaceHeight(road,point.x,point.z)
    for (let i=0;i<t.localClods;i++) {
      const angle = 2*Math.PI*(i+draw())/t.localClods
      const size = 0.033+0.055*draw(), radius = 0.36+0.33*draw()
      const dx = Math.sin(angle)*radius, dz = Math.cos(angle)*radius
      const arc = 0.19+draw()*0.23, flight = 255+draw()*160
      const mesh = clods.length === t.maxClods ? clods.shift()!.mesh : crumbs[i%2].clone('clod')
      mesh.setEnabled(true)
      let rest: number | undefined
      clods.push({mesh,start,move(age) {
        const u = fraction(age/flight), roll = fraction((age-flight)/220)
        const distance = u*0.82+0.18*roll*(2-roll)
        const x = point.x+dx*distance, z = point.z+dz*distance
        const ground = surfaceHeight(road,x,z)
        if (roll===1) rest ??= ground
        const fade = fraction((t.clodLifeMs-age)/760)
        if (!fade || (rest!==undefined && (Math.abs(ground-rest)>0.002 || pavedAt(road,{x,z})))) return false
        mesh.position.set(x,Math.max(ground,y+(ground-y)*u+4*arc*u*(1-u))+size*0.32*fade,z)
        mesh.rotation.set(angle+4*distance,angle,2*distance)
        mesh.scaling.set(size*fade,size*0.85*fade,size*1.23*fade)
        return true
      }})
    }
  }
  function dust(start: number, at: Vector3, hard: boolean, mining = false) {
    const strength = hard ? 1.65 : 0.66
    const bits = Array.from({ length: Math.round(t.dustCount * strength) }, (_, i) =>
      shape(material, taper(mining ? (i % 2 ? '#6b6870' : '#dedad2') : (i % 2 ? '#d99c62' : '#efc28b'), 0, 0, 0, t.dustSize, t.dustSize * 0.63, t.dustSize)))
    flights.push({ start, duration: t.dustMs, bits, update(p) {
      bits.forEach((bit, i) => {
        const angle = 2 * Math.PI * i / bits.length
        const r = (mining ? 0.16 : t.ramWidth * (hard ? 0.8 : 0.57)) + t.dustRadius * strength * p * (0.75 + 0.22 * Math.sin(i * 5))
        const y = mining && i % 2 ? 1.2 * p - 1.7 * p * p : t.dustSize + p * t.dustHeight * strength
        bit.position.set(at.x + r * Math.cos(angle), at.y + y, at.z + r * Math.sin(angle))
        bit.rotation.z = i + p
        bit.scaling.setAll((1 - p) * (1 + 0.35 * Math.cos(i)))
      })
    } })
  }
  function animate(now: number) {
    for (let i=clods.length-1;i>=0;i--) if (!clods[i].move(now-clods[i].start)) {
      clods[i].mesh.dispose()
      clods.splice(i,1)
    }
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i]
      const p = fraction((now - f.start) / f.duration)
      f.update(p)
      if (p < 1) continue
      for (const bit of f.bits) bit.dispose()
      flights.splice(i, 1)
    }
  }
  function finishHeap(index: number, volume: number) {
    heap(index).scaling.setAll(heapScale(volume))
  }
  return { scatter, toss, dust, animate, finishHeap }
}
