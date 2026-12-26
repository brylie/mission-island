import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { crewArmClothing, cut } from './geometry/crew-clothing.ts'
import { salon } from './geometry/salon.ts'

const half = 0.5

// The torso patterns are stretched by a different amount on each axis. A joint
// that turns below that stretch would change the length and width of the limb.
// The mount sits between the two and undoes it, so an arm bends in even units.
export function mountArm(body: TransformNode, side: number) {
  const { pivot, elbow } = crewArmClothing
  const scene = body.getScene()
  const mount = new TransformNode('Shoulder mount', scene)
  mount.parent = body
  mount.position.set(side * pivot.x, pivot.y, pivot.z)
  const arm = new TransformNode('Shoulder', scene)
  arm.parent = mount
  const hand = new TransformNode('Elbow', scene)
  hand.parent = arm
  hand.setPivotPoint(new Vector3(side * elbow.x, elbow.y, elbow.z))
  fitMount(arm)
  return { mount, arm, hand }
}

const mountOf = (arm: TransformNode) => arm.parent as TransformNode
const torsoOf = (arm: TransformNode) => (mountOf(arm).parent as TransformNode).scaling

// A taller person has longer arms and larger hands in the same proportions.
// Call this after any change to the scale of the torso.
export function fitMount(arm: TransformNode) {
  const { x, y, z } = torsoOf(arm)
  const size = y / salon.stature.medium
  mountOf(arm).scaling.set(size / x, size / y, size / z)
}

// How far the torso opening departs from the regular build, in arm units.
export function shoulderBreadth(arm: TransformNode, result: Vector3) {
  const { x, y, z } = torsoOf(arm)
  const size = y / salon.stature.medium
  return result.set(x / (cut.width * size), 1, z / (cut.depth * size))
}

// Follow the build at the shoulder and ease to the shared hand at the wrist.
export function armFullness(y: number) {
  const [wrist] = crewArmClothing.forearm[0]
  return Math.min(1, Math.max(0, 1 - y / wrist))
}

// The rigid roll swells about its own centre so it still wraps the sleeve.
export function fitCuff(roll: Mesh, arm: TransformNode, side: number) {
  const rows = crewArmClothing.cuff
  const [y, x, z] = rows[Math.floor(rows.length * half)]
  const breadth = shoulderBreadth(arm, new Vector3())
  const fullness = armFullness(y)
  const wide = (breadth.x - 1) * fullness, deep = (breadth.z - 1) * fullness
  roll.scaling.set(1 + wide, 1, 1 + deep)
  roll.position.set(-side * x * wide, 0, -z * deep)
}
