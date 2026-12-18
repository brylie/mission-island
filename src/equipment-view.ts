import { Quaternion } from '@babylonjs/core/Maths/math.vector'
import { cargoTag as cargoTagShape } from './assets/geometry/starter-cues'
import { createSupply } from './assets/props'
import type { MeshFactory } from './island-meshes'
import { moveTo } from './island-render-pose'
import type { Item } from './protocol'
import { itemScale } from './rescue-gear'
import { itemStarts } from './world'

// One mesh per host item, built from the same table the host uses.
export function createItemNodes(meshes: MeshFactory) {
  return itemStarts.map(({ kind }, id) => {
    const node = createSupply(meshes, kind)
    node.scaling.setAll(itemScale({ id }))
    const cargoTag = kind === 'crate' ? meshes.box(...cargoTagShape.box, cargoTagShape.color, node, false) : undefined
    cargoTag?.setEnabled(false)
    node.setEnabled(false)
    return { node, cargoTag }
  })
}

export function moveEquipment(node: ReturnType<typeof createSupply>, item: Item, factor: number) {
  const smooth = node.isEnabled()
  moveTo(node, item, item.y, factor)
  if (item.rotation) {
    const { x, y, z, w } = item.rotation
    const target = new Quaternion(x, y, z, w)
    node.rotationQuaternion = smooth && node.rotationQuaternion
      ? Quaternion.Slerp(node.rotationQuaternion, target, factor)
      : target
  }
  else {
    node.rotationQuaternion = null
    node.rotation.y = item.heading
  }
}
