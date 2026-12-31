import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { Vector3 } from '@babylonjs/core/Maths/math.vector'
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

export function sound(kind: 'finish' | 'hard' | 'ordinary' | 'chip') {
  if (!audio) return
  const start = audio.currentTime
  const source = audio.createOscillator()
  const gain = audio.createGain()
  const finish = kind === 'finish', hard = kind === 'hard'
  const duration = finish ? 0.29 : hard ? 0.21 : 0.13
  source.type = finish ? 'sine' : 'triangle'
  const chip = kind === 'chip'
  source.frequency.setValueAtTime(chip ? 1260 : finish ? 540 : hard ? 112 : 184, start)
  source.frequency.exponentialRampToValueAtTime(chip ? 348 : finish ? 1180 : hard ? 39 : 88, start + duration * 0.55)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(finish ? 0.12 : hard ? 0.44 : 0.22, start + 0.005)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  source.connect(gain).connect(audio.destination)
  source.start(start)
  source.stop(start + duration)
}

export function cues(plain: StandardMaterial, tiles: Mesh[][]) {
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
      const rim = xyz && (Math.abs(xyz[j]) > t.width / 2 - 0.14 || Math.abs(xyz[j + 2]) > t.length / 2 - 0.14)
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
  const flashes = new Map<number, number>()
  let last: Mesh | undefined
  function flash(id: number, now: number) {
    flashes.set(id, now)
  }
  function update(now: number, focus?: Mesh, point?: Vector3) {
    if (last !== focus) {
      if (last) tint(last, 0)
      if (focus) tint(focus, focus.metadata?.kind === 'boulder' ? 0.34 : 0.72)
      last = focus
    }
    mark.setEnabled(!!point)
    if (point) mark.position.set(point.x, point.y + 0.044, point.z)
    for (const [id, start] of flashes) {
      const p = Math.min(1, (now - start) / t.flashMs)
      const light = p === 1 ? 0 : 0.7 * Math.sin(Math.PI * Math.sqrt(p))
      for (const mesh of tiles[id]) if (mesh !== focus) tint(mesh, light, true)
      if (p === 1) flashes.delete(id)
    }
  }
  return { flash, update, resetBed: (mesh: Mesh) => originals.delete(mesh) }
}
