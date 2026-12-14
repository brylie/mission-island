import { roeDeerModel as rig } from '../assets/geometry/roe-deer.ts'
import { offset, type Point, type Pose } from '../world.ts'
import { animalSides, footPosition, sideKey, solveLeg, type AnimalPose } from './animal-pose.ts'

const footing = 0.37
const span = footing + footing
const upright = -0.26
const soleTolerance = 0.013
const reachMargin = 0.974
const foreStagger = 0.089
const hindStagger = -0.051
const grazingPitch = 1.45
const fullGrazing = 1.77
const muzzleMin = 0.036
const muzzleMax = 0.081
const sampleCount = 5
const reachPerRadian = 0.42
const maxReach = 2.16
const maxPitch = 0.46
const axisZ = 2

// Keep the animation's fore/aft steps and swing clearance. Tilt the shoulders
// to the actual fall line, then lower the whole pelvis only as much as the
// downhill leg needs. The other three knees take up the difference.
export function roeStance(pose: AnimalPose, at: Pose, height: (p: Point) => number, stance = 1) {
  if (pose.lift < upright) return pose
  const ground = height(at)
  const rise = (x: number, z: number) => height(offset(at, x, z)) - ground
  const grade = Math.atan2(rise(0, footing) - rise(0, -footing), span)
  const pitch = pose.pitch - Math.max(-maxPitch, Math.min(maxPitch, grade))
  let lift = pose.lift
  const contacts = []
  for (const name of ['fore', 'hind'] as const) {
    const leg = rig.legs[name]
    const [across, up, forward] = rig.joints[leg.upper].pivot
    const base = rig.joints.body.pivot[1] + up * Math.cos(pitch) - forward * Math.sin(pitch)
    const hipZ = up * Math.sin(pitch) + forward * Math.cos(pitch)
    for (const [side, sign] of animalSides) {
      const foot = footPosition('roe-deer', name, side, pose)
      foot.z += sign * stance * (name === 'fore' ? foreStagger : hindStagger)
      const floor = rise(sign * across, foot.z)
      const target = { z: foot.z, y: floor + Math.max(0, foot.y - soleTolerance) }
      const reach = (leg.upperM + leg.lowerM) * reachMargin
      const dz = target.z - hipZ
      lift = Math.min(lift, target.y + Math.sqrt(Math.max(0, reach * reach - dz * dz)) - base)
      contacts.push({ leg, side, base, hipZ, target })
    }
  }
  for (const { leg, side, base, hipZ, target } of contacts) {
    const solved = solveLeg(leg, { y: base + lift, z: hipZ }, target, pitch)
    pose.joints[sideKey(leg.upper, side)].x = solved.upper
    pose.joints[sideKey(leg.lower, side)].x = solved.lower
  }
  pose.pitch = pitch
  pose.lift = lift
  // Follow the bank under the muzzle as the neck comes down. Allow
  // some room for chewing and do not force the head through its chest.
  const blend = Math.min(1, (pose.joints.neck.x - grazingPitch) / (fullGrazing - grazingPitch))
  if (blend > 0) {
    for (let i = 0; i < sampleCount; i++) {
      const nose = muzzle(pose)
      const gap = nose.y - rise(0, nose.z)
      const error = gap - Math.max(muzzleMin, Math.min(muzzleMax, gap))
      if (!error) break
      pose.joints.neck.x = Math.min(maxReach, pose.joints.neck.x + error * blend / reachPerRadian)
    }
  }
  return pose
}

// Position of the nose tip relative to the feet for checking the grazing
// clip (head and neck held on the sagittal plane).
export function muzzle(pose: AnimalPose) {
  const { body, neck, head } = rig.joints
  const nose = head.shapes.find((s) => s.paint === 'dark')!.at
  const height = (p: readonly number[], pitch: number) => p[1] * Math.cos(pitch) - p[axisZ] * Math.sin(pitch)
  const angle = pose.pitch + pose.joints.neck.x
  const forward = (p: readonly number[], pitch: number) => p[axisZ] * Math.cos(pitch) + p[1] * Math.sin(pitch)
  return {
    y: body.pivot[1] + pose.lift + height(neck.pivot, pose.pitch) + height(head.pivot, angle) + height(nose, angle + pose.joints.head.x),
    z: forward(neck.pivot, pose.pitch) + forward(head.pivot, angle) + forward(nose, angle + pose.joints.head.x),
  }
}
