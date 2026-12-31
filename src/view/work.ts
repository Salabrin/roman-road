import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { tuning as t } from '../tuning.ts'
import { box, shape, taper } from './shapes.ts'
import type { Bed } from '../rules/bed.ts'

export type Contact = { at: Vector3, yaw: number }
export type Drive = Contact & { start: number, lifted?: number }

const fraction = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => x * x * (3 - 2 * x)
const bankX = t.width / 2 + t.bankOffset

// Active tools pivot about the cutting edge or the striking face in world
// space. Their resting counterparts are part of the first-person overlay.
export function workTools(material: StandardMaterial) {
  function handle(base: number) {
    const top = base + t.shaftLength
    return [
      box('#a46034', 0, base + t.shaftLength / 2, 0, 0.09, t.shaftLength, 0.09),
      box('#6a3828', 0, top - 0.085, 0, 0.11, 0.23, 0.11),
      box('#efbb53', 0, top - 0.22, 0, 0.115, 0.05, 0.115),
      box('#d9905f', 0.04, top - 0.11, -0.04, 0.21, 0.21, 0.19),
      box('#f1af75', -0.052, top - 0.115, -0.12, 0.11, 0.1, 0.09, 0.37),
      box('#993b28', 0.15, top - 0.11, -0.14, 0.16, 0.2, 0.18, 0.18),
      box('#eba26c', -0.04, base + 0.43, -0.04, 0.21, 0.2, 0.19),
      box('#f1af75', 0.052, base + 0.46, -0.12, 0.11, 0.1, 0.09, -0.37),
      box('#993b28', -0.15, base + 0.43, -0.13, 0.16, 0.19, 0.18, -0.18),
    ]
  }
  const blade = shape(material,
    box('#67778e', 0, t.spadeHeight / 2, 0, t.spadeWidth, t.spadeHeight, 0.07),
    box('#dfebeb', 0, 0.035, 0, t.spadeWidth, 0.07, 0.08),
    box('#b1bdc4', 0, t.spadeHeight, 0, t.spadeWidth, 0.04, 0.11),
    ...handle(t.spadeHeight * 0.68))
  const head = shape(material,
    box('#844829', 0, t.ramHeight / 2, 0, t.ramWidth, t.ramHeight, t.ramWidth),
    box('#4d5a70', 0, 0.06, 0, t.ramWidth + 0.04, 0.12, t.ramWidth + 0.04),
    box('#d6ab67', 0, t.ramHeight, 0, t.ramWidth, 0.04, t.ramWidth),
    ...handle(t.ramHeight))
  function place(mesh: Mesh, contact: Contact, height: number, tilt: number) {
    mesh.position.copyFrom(contact.at)
    mesh.position.y += height
    mesh.rotation.set(tilt, contact.yaw, mesh === head ? 0 : -0.09)
  }
  return (now: number, drive?: Drive, blow?: Contact, lift = 0) => {
    blade.setEnabled(!!drive)
    head.setEnabled(!!blow)
    if (drive) {
      const sink = smooth(fraction(((drive.lifted ?? now) - drive.start) / t.driveMs))
      const up = drive.lifted === undefined ? 0 : smooth(fraction((now - drive.lifted) / t.heaveMs))
      const y = t.spadeLift - (t.spadeLift + t.spadeSink) * sink
      place(blade, drive, y + (t.spadeLift - y) * up, -0.32 - 0.88 * up)
    }
    if (blow) place(head, blow, t.ramLift * lift, -0.08 * lift)
  }
}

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
