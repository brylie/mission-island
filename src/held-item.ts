import { Quaternion } from '@babylonjs/core/Maths/math.vector.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { crewGroundClearance } from './island-render-settings.ts'
import type { Item, Player } from './protocol.ts'
import { localPoint, offset } from './world.ts'

const turned = new Quaternion()

// The host places a held item beside its carrier. Draw it at the same place beside the figure on screen. If the item
// were smoothed on its own it would lag in a jump and cut across the body in a turn, and the handle would leave the hand.
export function carryWith(node: TransformNode, item: Item, holder: Player, figure: TransformNode) {
  const beside = localPoint(holder, item)
  const { position, rotation } = figure
  const { x, z } = offset({ x: position.x, z: position.z, heading: rotation.y }, beside.x, beside.z)
  node.position.set(x, position.y - crewGroundClearance + item.y - holder.y, z)
  const turn = rotation.y - holder.heading
  if (item.rotation) {
    const { x: qx, y, z: qz, w } = item.rotation
    node.rotationQuaternion = Quaternion.RotationYawPitchRoll(turn, 0, 0).multiplyToRef(turned.set(qx, y, qz, w), node.rotationQuaternion ?? new Quaternion())
  }
  else {
    node.rotationQuaternion = null
    node.rotation.y = item.heading + turn
  }
  node.setEnabled(true)
}

export function carriedOnFoot(holder: Player | undefined): holder is Player {
  return Boolean(holder && !holder.seat && !holder.swimming && !holder.sleeping && holder.sitting === undefined)
}
