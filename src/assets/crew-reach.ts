import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { crateGrip, crateMount, crateSize, extinguisherModel, extinguisherMount, loanToolboxModel, ringBuoyMount, toolboxMount } from './geometry/supply-props.ts'
import { gearHold, ringBuoyModel, ringBuoyScale } from './geometry/rescue-gear.ts'
import { oddCarry, oddHold } from './geometry/odd-jobs.ts'
import { crewGroundClearance } from '../island-render-settings.ts'
import { crewArmClothing, crewHipHeight } from './geometry/crew-clothing.ts'
import { salon } from './geometry/salon.ts'
import { teaService } from './geometry/tea-room.ts'
import { crewHandleGrip, crewToolGrip, cupGrip, trayGrip, triggerGrip } from './geometry/crew-equipment.ts'
import { compactTractorBody } from './geometry/compact-tractor.ts'
import { cabTrim } from './geometry/road-cab.ts'
import { goldfinch, organKit } from './geometry/goldfinch.ts'
import { barrowRig } from '../barrow.ts'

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

const reachMargin = 0.0001

// The shoulder rests at the origin of its mount.
export function releaseShoulder(arm: TransformNode) {
  arm.position.setAll(0)
}

// Where the fingers close round a handle, in the world. The hand node itself turns at
// the elbow and its origin stays near the shoulder, so never hang a prop from it.
export function fistPoint(hand: TransformNode, sign: number, result = new Vector3()) {
  const { offsetX, y, z } = crewHandleGrip
  return Vector3.TransformCoordinatesFromFloatsToRef(sign * offsetX, y, z, hand.computeWorldMatrix(true), result)
}

// Solve in the frame of the shoulder mount, first bending the elbow, then rolling
// and pitching the whole arm. Always start at the shoulder's resting pivot.
export function holdPoint(arm: TransformNode, target: Vector3, sign: number, grip: { offsetX: number, y: number, z: number } = crewToolGrip) {
  releaseShoulder(arm)
  const e = crewArmClothing.elbow
  const mount = arm.parent as TransformNode
  mount.parent?.computeWorldMatrix(true)
  const p = Vector3.TransformCoordinates(target, Matrix.Invert(mount.computeWorldMatrix(true))).subtractInPlace(arm.position)
  const gx = grip.offsetX * sign
  const by = grip.y - e.y, bz = grip.z - e.z
  // The shoulder can glide forward at the end of a reach. Keep the two
  // segment lengths fixed, moving the sleeve socket along the reach axis.
  const length = Math.hypot(gx, Math.hypot(e.y, e.z) + Math.hypot(by, bz)) - reachMargin
  const distance = p.length()
  if (distance > length) {
    p.scaleAndAddToRef(1 - length / distance, arm.position)
    p.scaleInPlace(length / distance)
  }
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

// Turn a solved arm about the line from its shoulder to the grip. The hand
// keeps its mark while the elbow opens away from the ribs.
export function swivelElbow(arm: TransformNode, target: Vector3, angle: number) {
  const axis = Vector3.TransformCoordinates(target, Matrix.Invert(arm.parent!.computeWorldMatrix(true))).subtractInPlace(arm.position).normalize()
  const twist = Quaternion.RotationAxis(axis, angle)
  twist.multiply(Quaternion.FromEulerVector(arm.rotation)).toEulerAnglesToRef(arm.rotation)
}

// A taller torso stretches upward from the hips, so the lips and elbows rise
// but do not move forward.
const statureOf = (torsoHeight: number) => torsoHeight / salon.stature.medium
const risen = (y: number, torsoHeight: number) => crewHipHeight + (y - crewHipHeight) * statureOf(torsoHeight)

export function sipPoint(torsoHeight: number) {
  const { sip } = teaService
  return new Vector3(sip.x, risen(sip.y, torsoHeight), sip.z)
}

// The middle of the carried tray, in the carrier's own space.
export function trayPoint(torsoHeight: number) {
  const { up, ahead } = teaService.tray
  return new Vector3(0, risen(up, torsoHeight), ahead)
}

// Each hand meets the lower outside edge of its end of the tray.
export function holdTray(arm: TransformNode, root: TransformNode, sign: number, torsoHeight: number) {
  const { w, board, back } = teaService.tray
  const local = trayPoint(torsoHeight).addInPlaceFromFloats(sign * (w + board) / twice, -board / twice, -back)
  return holdPoint(arm, Vector3.TransformCoordinates(local, root.computeWorldMatrix(true)), sign, trayGrip)
}

// The hand grows with the person and the cup does not, so its radius shrinks beside a larger palm.
export function holdCup(arm: TransformNode, middle: Vector3, sign: number, torsoHeight: number) {
  const { top, foot } = teaService.cup
  const radius = (top + foot) / twice / statureOf(torsoHeight)
  return holdPoint(arm, middle, sign, { ...cupGrip, offsetX: cupGrip.offsetX - radius })
}

// The can stays on the host mount. Only the handle offset shrinks for
// the compact pickup model. Aim inside the curl of the fingers.
export function holdExtinguisher(arm: TransformNode, root: TransformNode, scale = 1) {
  const { x, y, z } = extinguisherMount
  const h = extinguisherModel.handle
  const local = new Vector3(x + h.x * scale, y - crewGroundClearance + h.y * scale, z + h.z * scale)
  return holdPoint(arm, Vector3.TransformCoordinates(local, root.computeWorldMatrix(true)), -1, triggerGrip)
}

// The host sets a held thing above the player's feet, and the figure is drawn slightly higher.
function holdHung(arm: TransformNode, root: TransformNode, x: number, y: number, z: number, sign = -1) {
  return holdPoint(arm, Vector3.TransformCoordinatesFromFloatsToRef(x, y - crewGroundClearance, z, root.computeWorldMatrix(true), new Vector3()), sign, crewHandleGrip)
}

export function holdToolbox(arm: TransformNode, root: TransformNode) {
  const { x, y, z } = toolboxMount
  return holdHung(arm, root, x, y + loanToolboxModel.handle.y, z)
}

// The ring stands on edge, so its thickness runs across the body. The fist closes on the top of the grab line.
export function holdRingBuoy(arm: TransformNode, root: TransformNode) {
  const { x, y, z } = ringBuoyMount
  const { line } = ringBuoyModel
  return holdHung(arm, root, x - line.y * ringBuoyScale, y + line.diameter / twice * ringBuoyScale, z)
}

// Small gear goes to the hand, so the hand goes to the same point at every height.
export function holdGear(arm: TransformNode, root: TransformNode, kind: keyof typeof gearHold) {
  const [x, y, z] = gearHold[kind].fist
  return holdHung(arm, root, x, y, z, 1)
}

// A bucket, kit or parcel hangs from the right fist, held out past the leg.
export function holdOddLoad(arm: TransformNode, root: TransformNode, load: keyof typeof oddCarry) {
  const { y, z } = oddHold
  return holdPoint(arm, Vector3.TransformCoordinatesFromFloatsToRef(oddCarry[load].out, y, z, root.computeWorldMatrix(true), new Vector3()), 1, crewHandleGrip)
}

// Hang it upright below whatever the fist is doing, so it never leaves the hand mid-blend.
export function hangOddLoad(prop: TransformNode, load: keyof typeof oddCarry, hand: TransformNode, heading: number) {
  fistPoint(hand, 1, prop.position)
  prop.position.y -= oddCarry[load].drop
  prop.rotation.y = heading + oddHold.turn
}

export function holdCrate(arm: TransformNode, root: TransformNode, sign: number, wind: number) {
  const local = new Vector3(crateGrip.x * sign, crateMount.y - crewGroundClearance - crateGrip.down + crateMount.windupLift * wind, crateMount.z - crateSize / twice - crateGrip.pad)
  return holdPoint(arm, Vector3.TransformCoordinates(local, root.computeWorldMatrix(true)), sign)
}

// The pushed frame leans about its axle, so its handles rise and come back toward the farmer.
export function holdBarrow(arm: TransformNode, root: TransformNode, sign: number) {
  const { grip, lift, pushOffset, wheelRadius, wheelZ, handHold } = barrowRig
  const y = grip.y - wheelRadius
  const z = grip.z - handHold - wheelZ
  const local = new Vector3(
    grip.x * sign,
    wheelRadius + y * Math.cos(lift) - z * Math.sin(lift),
    pushOffset + wheelZ + y * Math.sin(lift) + z * Math.cos(lift),
  )
  return holdPoint(arm, Vector3.TransformCoordinates(local, root.computeWorldMatrix(true)), sign)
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

// The seat sits below the articulated rig's hip. Express the grip relative
// to this origin so suspension and banks move the rider and the rim as one.
export function steeringGrip(model: 'flatbed' | 'pickup' | 'tractor', sign: number, steering: number) {
  const { wheel, wheelGesture, operator } = cabTrim
  const tractor = compactTractorBody.steering.wheel
  const farm = model === 'tractor'
  const rim = farm ? tractor : wheel
  const y = farm ? tractor.center[1] - operator.y : wheel.y
  const z = farm ? tractor.center[2] - operator.z : wheel.z
  const turn = steering * wheelGesture.turn
  const radius = rim.diameter / twice
  const dx = radius * Math.cos(turn) * sign
  const dy = -radius * Math.sin(turn) * sign
  return new Vector3(dx, y + dy * Math.sin(rim.tilt), z - dy * Math.cos(rim.tilt))
}
