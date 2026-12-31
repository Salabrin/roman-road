import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { box, shape, rockColor } from './shapes.ts'
import { tuning as t } from '../tuning.ts'
import type { Tool } from '../content.ts'

export function hands(camera: FreeCamera, material: StandardMaterial) {
  const grip = new TransformNode('grip', material.getScene())
  grip.parent = camera
  const skin = '#dc9666', cuff = '#913f31', wood = '#945731', iron = '#586478', edge = '#ced7da'
  function hand(side: number) {
    const mesh = shape(material,
      box(cuff, 0.045 * side, -0.09, -0.08, 0.125, 0.23, 0.13, 0.43 * side, 0.64),
      box('#ddaa55', 0.018 * side, -0.045, -0.025, 0.13, 0.036, 0.136, 0.43 * side, 0.64),
      box(skin, 0, 0.026, 0, 0.134, 0.13, 0.13, 0.26 * side),
      box('#f5af7a', -0.05 * side, 0.047, -0.052, 0.061, 0.085, 0.052, -0.55 * side))
    mesh.parent = grip
    return mesh
  }
  const left = hand(-1), right = hand(1)
  const shaft = () => box(wood, 0, 0, 0, 0.05, 0.51, 0.05)
  const models = {
    billhook: shape(material, shaft(),
      box('#634535', 0, 0.21, 0, 0.069, 0.08, 0.065),
      box(iron, -0.005, 0.347, 0, 0.094, 0.22, 0.032),
      box(edge, -0.055, 0.347, 0, 0.02, 0.22, 0.033),
      box(iron, -0.048, 0.455, 0, 0.18, 0.076, 0.034, 0.16),
      box(edge, -0.134, 0.407, 0, 0.048, 0.11, 0.033, -0.43)),
    rammer: shape(material, shaft(),
      box('#67432d', 0, 0.31, 0, 0.215, 0.19, 0.21),
      box(wood, 0, 0.31, -0.108, 0.185, 0.16, 0.016),
      box(iron, 0, 0.413, 0, 0.25, 0.055, 0.24)),
    spade: shape(material, shaft(),
      box(iron, 0, 0.315, 0, 0.206, 0.197, 0.047),
      box(edge, 0, 0.42, 0, 0.207, 0.025, 0.048),
      box('#748497', 0, 0.235, -0.025, 0.06, 0.148, 0.05)),
  }
  const stones = Array.from({ length: t.slots }, (_, i) =>
    shape(material, box(rockColor(i), 0, -0.368, 0.72, 0.53, 0.16, 0.32)))
  for (const mesh of [left, right, ...Object.values(models), ...stones]) {
    mesh.parent = grip
    mesh.renderingGroupId = 1
  }
  return (tool: Tool, held: number | undefined, swing: number, beat: number, fill: number) => {
    const bare = tool === 'hands'
    for (const [name, mesh] of Object.entries(models)) mesh.setEnabled(name === tool)
    stones.forEach((stone, i) => stone.setEnabled(bare && held === i))
    const dx = bare && held !== undefined ? 0.27 : 0.57
    left.position.set(-dx, -0.39, 0.67)
    right.position.set(bare ? dx : 0.64, -0.39, 0.67)
    if (!bare) {
      const model = models[tool]
      if (tool === 'rammer') right.position.y -= 0.075
      model.position.copyFrom(right.position)
      model.scaling.setAll(tool === 'rammer' ? 0.74 : 0.86)
      model.rotation.set(0.41 + swing * 1.15 + fill * 0.88, -0.2, 0.035 + swing * 0.8)
    }
    grip.position.set(-swing * 0.09, (bare ? swing : -swing) * 0.06 + beat * 0.11, beat * 0.065)
  }
}

export function swingAt(age: number) {
  return Math.sin(Math.PI * Math.min(age / t.swingMs, 1))
}
