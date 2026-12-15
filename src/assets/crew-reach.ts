import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { crewArmClothing } from './geometry/crew-clothing.ts'
import { crewToolGrip } from './geometry/crew-equipment.ts'
import { goldfinch, organKit } from './geometry/goldfinch.ts'

const key = organKit.keysAtMarket
const turns = Math.PI + Math.PI
const twice = 2
const small = 0.0001
const clamp = (v: number) => Math.min(1, Math.max(-1, v))

export function crankAngle(age: number) {
  return age < goldfinch.call ? age * key.turns * turns / goldfinch.call : 0
}

export function knobAt(sign: number, age: number) {
  const angle = crankAngle(age)
  return new Vector3(goldfinch.market.x + sign * key.x - Math.sin(angle) * key.sweep, key.y + Math.cos(angle) * key.sweep, goldfinch.market.z + key.z + key.reach)
}

// Work in the upper body's space so the hand doesn't leave its mark
// when the player leans into the crank. The elbow hinge turns around X.
// Solve the bend from shoulder-to-pad distance, accounting for the
// authored offsets of both joints. Roll, then pitch the whole arm.
export function holdPoint(arm: TransformNode, target: Vector3, sign: number) {
  const e = crewArmClothing.elbow
  const p = Vector3.TransformCoordinates(target, Matrix.Invert(arm.parent!.computeWorldMatrix(true))).subtractInPlace(arm.position)
  const gx = crewToolGrip.offsetX * sign
  const by = crewToolGrip.y - e.y, bz = crewToolGrip.z - e.z
  const dot = e.y * by + e.z * bz, cross = e.y * bz - e.z * by
  const reach = p.lengthSquared() - gx * gx - e.y * e.y - e.z * e.z - by * by - bz * bz
  const elbow = Math.atan2(cross, dot) + Math.acos(clamp(reach / (twice * Math.hypot(dot, cross))))
  const y = e.y + by * Math.cos(elbow) + bz * Math.sin(elbow)
  const z = e.z + bz * Math.cos(elbow) - by * Math.sin(elbow)
  const roll = Math.asin(clamp(p.x / Math.max(small, Math.hypot(gx, y)))) - Math.atan2(gx, -y)
  const low = y * Math.cos(roll) + gx * Math.sin(roll)
  const pitch = Math.atan2(z, -low) - Math.atan2(p.z, -p.y)
  return { arm: pitch, side: roll * sign, elbow }
}

export function reachKnob(arm: TransformNode, sign: number, age: number, rest: { arm: number, side: number, elbow: number }) {
  const pose = holdPoint(arm, knobAt(sign, age), sign)
  const blend = Math.min(1, age / key.ease, (goldfinch.call - age) / key.ease)
  return {
    arm: rest.arm + (pose.arm - rest.arm) * blend,
    side: rest.side + (pose.side - rest.side) * blend,
    elbow: rest.elbow + (pose.elbow - rest.elbow) * blend,
  }
}
