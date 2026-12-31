import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Road } from '../rules/road.ts'
import { surfaceHeight } from './surface.ts'
import { cells, places } from '../rules/bed.ts'
import type { Bed } from '../rules/bed.ts'
import { tuning as t } from '../tuning.ts'
import { box, shape } from './shapes.ts'

// Unlock only in the player's click handler. Each effect has a short
// attack and decays to silence before its oscillator is discarded.
let audio: AudioContext | undefined
export function unlockSound() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}

export function sound(kind: 'finish' | 'hard' | 'ordinary' | 'chip' | 'knock') {
  if (!audio) return
  const start = audio.currentTime
  const source = audio.createOscillator()
  const gain = audio.createGain()
  const finish = kind === 'finish', hard = kind === 'hard'
  const duration = finish ? 0.29 : hard ? 0.21 : 0.13
  source.type = kind === 'knock' ? 'square' : finish ? 'sine' : 'triangle'
  const chip = kind === 'chip'
  source.frequency.setValueAtTime(kind === 'knock' ? 680 : chip ? 1260 : finish ? 540 : hard ? 112 : 184, start)
  source.frequency.exponentialRampToValueAtTime(kind === 'knock' ? 170 : chip ? 348 : finish ? 1180 : hard ? 39 : 88, start + duration * 0.55)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(finish ? 0.12 : hard ? 0.44 : 0.22, start + 0.005)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  source.connect(gain).connect(audio.destination)
  source.start(start)
  source.stop(start + duration)
}

export function cues(plain: StandardMaterial, tiles: Mesh[][], road: Road) {
  // These stand-ins use baked vertex colours. Keep the original values
  // intact so the end of a highlight cannot leave a tint on the ground.
  const originals = new WeakMap<Mesh, Float32Array>()
  function tint(mesh: Mesh, strength: number, flash = false) {
    if (mesh.isDisposed()) return
    let base = originals.get(mesh)
    if (!base) {
      base = new Float32Array(mesh.getVerticesData('color')!)
      originals.set(mesh, base)
    }
    const colors = mesh.getVerticesData('color')!
    const xyz = flash && mesh.name === 'bed' ? mesh.getVerticesData('position') : null
    for (let i = 0; i < colors.length; i += 4) {
      // Pulse the lip without washing out relief on the working surface.
      const j = i * 3 / 4
      const rim = xyz && (Math.abs(xyz[j]) > t.width / 2 - 0.14 || Math.abs(xyz[j + 2] - (mesh.metadata.tile + 0.5) * t.length) > t.length / 2 - 0.14)
      const light = xyz && !rim ? strength * 0.23 : strength
      colors[i] = base[i] + 0.96 * light
      colors[i + 1] = base[i + 1] + 0.68 * light
      colors[i + 2] = base[i + 2] + 0.24 * light
    }
    mesh.setVerticesData('color', colors, true)
    if (!strength) originals.delete(mesh)
  }
  const mark = shape(plain,
    ...[-1, 1].flatMap(side => [
      box('#ffde76', side * 0.235, 0, 0, 0.042, 0.026, 0.24),
      box('#ffde76', 0, 0, side * 0.235, 0.24, 0.026, 0.042),
    ]))
  const offsets = mark.getVerticesData('position')!
  const projected = new Float32Array(offsets.length)
  mark.setVerticesData('position', projected, true)
  function project(point: Vector3) {
    for (let i = 0; i < projected.length; i += 3) {
      const x = Math.max(-t.width / 2, Math.min(t.width / 2, point.x + offsets[i]))
      const z = Math.max(0, Math.min(t.length * t.tiles, point.z + offsets[i + 2]))
      projected[i] = x
      projected[i + 1] = surfaceHeight(road, x, z) + 0.044 + offsets[i + 1]
      projected[i + 2] = z
    }
    mark.updateVerticesData('position', projected, true)
  }
  const flashes = new Map<number, number>()
  let last: Mesh | undefined
  function flash(id: number, now: number) {
    flashes.set(id, now)
  }
  // Refusals move only the stand-ins. Restore a jumping stone before
  // reading its next physics pose, including on a sleeping pile.
  let bump: { mesh: Mesh, start: number, lift: number } | undefined
  function restore() {
    if (!bump) return
    bump.mesh.position.y -= bump.lift
    bump.mesh.rotation.z = 0
    bump.lift = 0
  }
  function knock(mesh: Mesh, start: number) {
    restore()
    bump = { mesh, start, lift: 0 }
  }

  let patch: { mesh: Mesh, start: number } | undefined
  function reject(bed: Bed, tile: number, index: number, start: number) {
    patch?.mesh.dispose()
    // Kick up clods from the actual unready samples inside this place.
    const fragments = places[index].filter(i => bed.soil[i] > -t.depth || bed.firmness[i] < 1)
    const samples = fragments.length ? fragments : places[index]
    const bits = samples.slice().sort((a, b) => Math.sin(a * a * 17) - Math.sin(b * b * 17)).slice(0, 36)
    const mesh = shape(plain, ...bits.map(i => {
      const size = 0.125 + 0.055 * Math.cos(i)
      return box(bed.soil[i] > -t.depth ? '#bf6735' : '#ffc87e',
        cells[i].x, bed.heights[i] + size / 2, cells[i].z + tile * t.length,
        size, size * 0.74, size * 1.2, Math.sin(i), Math.cos(i))
    }))
    patch = { mesh, start }
  }
  function update(now: number, focus?: Mesh, point?: Vector3) {
    if (bump) {
      const p = (now - bump.start) / t.refusalMs
      if (p >= 1 || bump.mesh.isDisposed()) bump = undefined
      else if (bump.mesh.metadata.kind === 'clump') bump.mesh.rotation.z = 0.49 * Math.sin(5 * Math.PI * p) * (1 - p)
      else {
        bump.lift = 0.24 * Math.sin(Math.PI * p)
        bump.mesh.position.y += bump.lift
      }
    }
    if (patch) {
      const p = (now - patch.start) / t.refusalMs
      patch.mesh.position.y = 0.08 * Math.sin(Math.PI * p)
      if (p >= 1) { patch.mesh.dispose(); patch = undefined }
    }
    if (last !== focus) {
      if (last) tint(last, 0)
      if (focus) tint(focus, focus.metadata?.kind === 'boulder' ? 0.34 : 0.72)
      last = focus
    }
    mark.setEnabled(!!point)
    if (point) project(point)
    for (const [id, start] of flashes) {
      const p = Math.min(1, (now - start) / t.flashMs)
      const light = p === 1 ? 0 : 0.7 * Math.sin(Math.PI * Math.sqrt(p))
      for (const mesh of tiles[id]) if (mesh !== focus) tint(mesh, light, true)
      if (p === 1) flashes.delete(id)
    }
  }
  return { flash, update, restore, knock, reject }
}
