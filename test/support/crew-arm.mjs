import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { fitMount, mountArm } from '../../src/assets/crew-shoulder.ts'
import { cut, patternHip, rise } from '../../src/assets/geometry/crew-clothing.ts'
import { crewToolGrip } from '../../src/assets/geometry/crew-equipment.ts'
import { salon } from '../../src/assets/geometry/salon.ts'

// The torso and both arms of the game rig, on the same mounts the game uses.
// Arms and hands are listed left then right, as they are on a crew member.
export function crewTorso(scene, root) {
  const body = new TransformNode('Spine', scene)
  if (root) body.parent = root
  body.setPivotPoint(new Vector3(0, patternHip, 0))
  body.position.y = rise
  const sides = [-1, 1].map((side) => mountArm(body, side))
  const arms = sides.map(({ arm }) => arm)
  const hands = sides.map(({ hand }) => hand)
  function fit(build = 'medium', stature = salon.stature.medium) {
    body.scaling.set(cut.width * salon.build[build], stature, cut.depth * salon.chest[build])
    for (const arm of arms) fitMount(arm)
  }
  fit()
  return { body, mounts: sides.map(({ mount }) => mount), arms, hands, fit }
}

export function applyHold({ arms, hands }, sign, pose) {
  const i = sign > 0 ? 1 : 0
  arms[i].rotation.set(pose.arm, 0, sign * pose.side)
  hands[i].rotation.x = -pose.elbow
}

export function palmOf({ hands }, sign, { offsetX, y, z } = crewToolGrip) {
  return Vector3.TransformCoordinates(new Vector3(sign * offsetX, y, z), worldOf(hands[sign > 0 ? 1 : 0]))
}

// Compute every ancestor first, since no frame is rendered between poses.
export function worldOf(node) {
  if (node.parent) worldOf(node.parent)
  return node.computeWorldMatrix(true)
}
