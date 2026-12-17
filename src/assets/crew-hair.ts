import { Color3 } from '@babylonjs/core/Maths/math.color'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { CrewAppearance } from '../crew-appearance'
import { fittedHaircut, lowBun } from './crew-haircuts'
import { locks as h } from './geometry/crew-hair'
import { brushed } from './brushed'
import { createIslandMaterial } from '../materials'

const chestnut = '#50382f'
const scalpShade = 0.89

export function createCrewHair(meshes: MeshFactory, head: TransformNode) {
  const root = new TransformNode('Hair fitting', meshes.scene)
  root.parent = head
  const gathered = fittedHaircut(meshes, root, 'bun', chestnut)
  const bun = lowBun(meshes, root, chestnut)
  const silk = createIslandMaterial(meshes.scene, 'Combed sheen', chestnut)
  silk.specularColor.set(...h.glaze)
  silk.specularPower = h.shine
  root.onDisposeObservable.addOnce(() => silk.dispose())
  let locks: ReturnType<typeof brushed> | undefined, previous = ''
  function fit(hex: string, style: NonNullable<CrewAppearance['hair']>, cap: boolean, openCrown = false) {
    root.setEnabled(style !== 'bare')
    if (style === 'bare') return
    const clipped = cap && !openCrown
    const key = style + clipped
    if (key !== previous) {
      if (locks) {
        meshes.shadows.removeShadowCaster(locks, false)
        locks.dispose()
      }
      locks = brushed(meshes, root, chestnut, style, clipped)
      locks.material = silk
      previous = key
    }
    const pigment = Color3.FromHexString(hex)
    silk.diffuseColor.copyFrom(pigment)
    gathered.setEnabled(!clipped && style !== 'coils' && style !== 'puff')
    gathered.material = meshes.paint(pigment.scale(scalpShade).toHexString())
    bun.setEnabled(style === 'bun')
    bun.material = silk
  }
  function breeze(time: number, motion: number, wet: number) {
    if (!locks || !locks.isEnabled()) return
    const sway = h.swing * (h.idle + motion) * (1 - h.drag * wet)
    locks.rotation.z = Math.sin(time * h.frequency) * sway
  }
  return { fit, breeze }
}
