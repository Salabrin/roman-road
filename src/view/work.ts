import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { tuning as t } from '../tuning.ts'
import { box, shape, taper } from './shapes.ts'
import type { Bed } from '../rules/bed.ts'

const fraction = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => x * x * (3 - 2 * x)
const bankX = t.width / 2 + t.bankOffset

export function earth(material: StandardMaterial) {
  const banks = new Map<number, Mesh>()
  const flights: { start: number, duration: number, bits: Mesh[], update: (p: number) => void }[] = []
  function bank(tile: number, sign: number) {
    const key = (tile + 1) * sign
    let mesh = banks.get(key)
    if (!mesh) {
      const step = (t.length - t.bankWidth) / (t.bankSegments - 1)
      const humps = Array.from({ length: t.bankSegments }, (_, i) => {
        const height = t.bankHeight * (0.85 + 0.14 * Math.sin(13 * tile + 1.1 * i))
        return taper(i % 3 ? '#9d542c' : '#a45a31', 0, height / 2, t.bankWidth / 2 + i * step,
          t.bankWidth, t.bankWidth * 0.45, height)
      })
      mesh = shape(material, ...humps)
      mesh.position.set(sign * bankX, 0, tile * t.length)
      mesh.scaling.y = 0
      banks.set(key, mesh)
    }
    return mesh
  }
  function toss(start: number, from: Vector3, tile: number, removed: Bed['removed'], amount: number) {
    const sign = from.x < 0 ? -1 : 1
    const pile = bank(tile, sign)
    const volume = removed[sign < 0 ? 'left' : 'right']
    const capacity = t.width * t.length * (t.depth + t.looseRelief)
    const scale = Math.sqrt(volume / capacity)
    const size = t.clodSize * Math.min(1, Math.cbrt(amount / (capacity / t.slots)))
    const bits = Array.from({ length: t.clods }, (_, i) =>
      shape(material, box(i % 2 ? '#82412a' : '#b56632', 0, 0, 0, size, size, size)))
    flights.push({ start: start + t.throwDelayMs, duration: t.throwMs, bits, update(p) {
      bits.forEach((bit, i) => {
        const u = fraction(p * (1 + 0.18 * i / bits.length))
        const z = Math.max(0.1, Math.min(t.length - 0.1, from.z - tile * t.length + 0.48 * Math.sin(i * 5)))
        bit.setEnabled(p > 0)
        bit.position.set(from.x + (sign * bankX - from.x) * u,
          from.y * (1 - u) + t.bankHeight * scale * u + 4 * u * (1 - u) * t.throwHeight * (1 + i * 0.04),
          from.z + (tile * t.length + z - from.z) * u)
        bit.rotation.set(i + 5 * u, 6 * u, i)
        bit.scaling.setAll(1 - smooth(fraction((u - 0.85) / 0.15)))
      })
      if (p === 1) pile.scaling.y = Math.max(scale, pile.scaling.y)
    } })
  }
  function dust(start: number, at: Vector3) {
    const bits = Array.from({ length: t.dustCount }, (_, i) =>
      shape(material, taper(i % 2 ? '#d99c62' : '#efc28b', 0, 0, 0, t.dustSize, t.dustSize * 0.63, t.dustSize)))
    flights.push({ start, duration: t.dustMs, bits, update(p) {
      bits.forEach((bit, i) => {
        const angle = 2 * Math.PI * i / bits.length
        const r = t.ramWidth * 0.7 + t.dustRadius * p * (0.75 + 0.22 * Math.sin(i * 5))
        bit.position.set(at.x + r * Math.cos(angle), at.y + t.dustSize + p * t.dustHeight, at.z + r * Math.sin(angle))
        bit.rotation.z = i + p
        bit.scaling.setAll((1 - p) * (1 + 0.35 * Math.cos(i)))
      })
    } })
  }
  function animate(now: number) {
    for (let i = flights.length - 1; i >= 0; i--) {
      const f = flights[i]
      const p = fraction((now - f.start) / f.duration)
      f.update(p)
      if (p < 1) continue
      for (const bit of f.bits) bit.dispose()
      flights.splice(i, 1)
    }
  }
  return { toss, dust, animate }
}
