import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { pickingHand, type supperScore } from '../mill-song.ts'
import type { createCrew } from './crew'
import { holdPoint } from './crew-reach.ts'
import { millStrings } from './geometry/mill-strings.ts'
import { lanternWater } from './geometry/lantern-site.ts'

const { table: t, string: s, play: p } = millStrings
const { hall } = lanternWater
type Score = NonNullable<ReturnType<typeof supperScore>>
type Player = ReturnType<typeof createCrew>

export function pick(artist: Pick<Player, 'arms' | 'hands' | 'fingers'>, score: Score, index: number, target: Vector3, weight: number) {
  const sign = index ? 1 : -1
  const { position, press, pull, motion } = pickingHand(score, !index)
  const reach = p.reach + p.pick * pull + p.nod * (1 - motion)
  const y = t.y + t.top + s.height + p.palm + p.lift * (1 - press) * motion
  const z = t.z + s.first - s.step * position + (1 - motion) * p.rest
  target.set(hall.x + t.x - sign * reach, hall.y + y, hall.z + z)
  const arm = artist.arms[index]
  arm.rotation.y = 0
  const pose = holdPoint(arm, target, sign)
  arm.rotation.x += (pose.arm - arm.rotation.x) * weight
  arm.rotation.z += (sign * pose.side - arm.rotation.z) * weight
  // Swivel around the line to the grip. The fingers keep their mark as
  // the elbow opens to the outside of the box and the wrist turns over.
  const axis = Vector3.TransformCoordinates(target, Matrix.Invert(arm.parent!.computeWorldMatrix(true))).subtractInPlace(arm.position).normalize()
  const twist = Quaternion.RotationAxis(axis, sign * p.swivel * weight)
  twist.multiply(Quaternion.FromEulerVector(arm.rotation)).toEulerAnglesToRef(arm.rotation)
  const hand = artist.hands[index].rotation
  hand.x += (-pose.elbow - hand.x) * weight
  artist.fingers[index].curl(p.curl + p.turn * pull, weight)
  return motion
}
