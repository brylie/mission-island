import { redFoxModel } from '../assets/geometry/red-fox.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { roeDeerModel } from '../assets/geometry/roe-deer.ts'
import { offset, type Point, type Pose } from '../world.ts'
import { animalSides, footPosition, settleRuff, sideKey, solveLeg, type AnimalPose } from './animal-pose.ts'

const footing = 0.37
const span = footing + footing
const soleTolerance = 0.013
const reachMargin = 0.974
const soleHalfWidth = 0.021
const heel = 0.019
const soleClearance = 0.001
const creaseLimit = 0.0038
const half = 0.5
const thrustStart = 0.45
const leadingNose = 0.534
const grazingPitch = 1.52
const fullGrazing = 1.98
const muzzleMin = 0.036
const muzzleMax = 0.052
const sampleCount = 5
const reachPerRadian = 0.32
const maxReach = 2.255
const maxPitch = 0.46
const axisZ = 2

// Keep the animation's fore/aft steps and swing clearance. Tilt the shoulders
// to the actual fall line, then lower the whole pelvis only as much as the
// downhill leg needs. The other three knees take up the difference.
function settleFeet(pose: AnimalPose, at: Pose, height: (p: Point) => number, fox: boolean, hold: number) {
  const rig = fox ? redFoxModel : roeDeerModel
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
      const foot = footPosition(fox ? 'red-fox' : 'roe-deer', name, side, pose)
      foot.z += hold * (forward - foot.z)
      foot.y *= 1 - hold
      const floor = rise(sign * across, foot.z)
      const target = { z: foot.z, y: floor + Math.max(0, foot.y - soleTolerance) }
      // Match the sole along and across the slope as the hoof plants.
      const plant = Math.max(0, 1 - (target.y - floor) / leg.padM)
      const toe = rise(sign * across, foot.z + leg.padM)
      const back = rise(sign * across, foot.z - heel)
      const left = rise(sign * across - soleHalfWidth, foot.z)
      const right = rise(sign * across + soleHalfWidth, foot.z)
      const toePitch = plant * Math.atan2(back - toe, leg.padM + heel)
      const toeRoll = plant * Math.atan2((right - left) * Math.cos(toePitch), soleHalfWidth + soleHalfWidth)
      // On a crease a rim reaches the ground before the centre.
      const crossLevel = (right + left) * half
      const along = (back * leg.padM + toe * heel) / (leg.padM + heel)
      const crease = Math.max(0, Math.max(crossLevel, along) - floor)
      target.y += plant * (soleClearance + Math.min(creaseLimit, crease))
      const reach = (leg.upperM + leg.lowerM) * reachMargin
      const dz = target.z - hipZ
      lift = Math.min(lift, target.y + Math.sqrt(Math.max(0, reach * reach - dz * dz)) - base)
      const toeOff = Math.atan2(target.y - floor, leg.padM)
      contacts.push({ name, leg, side, base, hipZ, target, toePitch, toeRoll, toeOff })
    }
  }
  for (const { name, leg, side, base, hipZ, target, toePitch, toeRoll, toeOff } of contacts) {
    const solved = solveLeg(leg, { y: base + lift, z: hipZ }, target, pitch)
    const upper = pose.joints[sideKey(leg.upper, side)]
    const lower = pose.joints[sideKey(leg.lower, side)]
    const hoof = pose.joints[sideKey(name + 'Foot', side)]
    const elbow = pose.joints[sideKey(leg.middle, side)]
    const original = upper.x + elbow.x + lower.x
    elbow.x = solved.middle
    upper.x = solved.upper
    const sweep = Math.min(toeOff, hoof.x + pose.pitch + original)
    hoof.x = sweep - solved.upper - solved.middle - solved.lower - pitch + toePitch
    hoof.z += toeRoll
    lower.x = solved.lower
  }
  pose.pitch = pitch
  pose.lift = lift
  return rise
}

const sniffHeight = 0.102
const sniffReach = 0.19
const lowerHead = 0.68

// A stationary fox keeps its paws on the bank while nosing the pears.
// Account for the neck turning either side of the centre of the trail.
export function foxStance(pose: AnimalPose, at: Pose, height: (p: Point) => number, plant: number) {
  const rise = settleFeet(pose, at, height, true, plant)
  const neck = pose.joints.neck
  for (let i = 0; i < sampleCount && neck.x > lowerHead; i++) {
    const nose = muzzle(pose, redFoxModel)
    const gap = nose.y - rise(nose.x, nose.z)
    if (gap >= sniffHeight) break
    neck.x = Math.max(lowerHead, neck.x + (gap - sniffHeight) / sniffReach)
  }
  return pose
}

export function roeStance(pose: AnimalPose, at: Pose, height: (p: Point) => number, stance = 1) {
  const rise = settleFeet(pose, at, height, false, 0)
  // Follow the bank under the muzzle as the neck comes down. Allow
  // some room for chewing and do not force the head through its chest.
  const { neck, head } = pose.joints
  // Let the nose lead the shoulder as the head comes through level.
  const turn = smoothstep((neck.x - thrustStart) / (fullGrazing - thrustStart))
  head.x += leadingNose * Math.sin(turn * Math.PI) * stance
  if (neck.x > grazingPitch) {
    const start = neck.x
    const blend = smoothstep((start - grazingPitch) / (fullGrazing - grazingPitch))
    for (let i = 0; i < sampleCount; i++) {
      const nose = muzzle(pose)
      const gap = nose.y - rise(0, nose.z)
      const error = gap - Math.max(muzzleMin, Math.min(muzzleMax, gap))
      if (!error) break
      neck.x = Math.min(maxReach, neck.x + error / reachPerRadian)
    }
    // Ease once, after finding the surface. Easing each iteration
    // would pull the muzzle forwards sharply on entering the blend.
    if (neck.x > start) neck.x = start + (neck.x - start) * blend
  }
  settleRuff(pose.joints)
  return pose
}

// Position of the nose tip relative to the feet for checking the grazing
// clip (head and neck held on the sagittal plane).
export function muzzle(pose: AnimalPose, rig: typeof roeDeerModel | typeof redFoxModel = roeDeerModel) {
  const { body, neck, head } = rig.joints
  const nose = head.shapes.find((s) => s.paint === 'dark')!.at
  const height = (p: readonly number[], pitch: number) => p[1] * Math.cos(pitch) - p[axisZ] * Math.sin(pitch)
  const angle = pose.pitch + pose.joints.neck.x
  const forward = (p: readonly number[], pitch: number) => p[axisZ] * Math.cos(pitch) + p[1] * Math.sin(pitch)
  const x = rig === redFoxModel ? (forward(head.pivot, pose.joints.neck.x) + forward(nose, pose.joints.neck.x + pose.joints.head.x)) * Math.sin(pose.joints.neck.y) : 0
  return {
    x,
    y: body.pivot[1] + pose.lift + height(neck.pivot, pose.pitch) + height(head.pivot, angle) + height(nose, angle + pose.joints.head.x),
    z: forward(neck.pivot, pose.pitch) + forward(head.pivot, angle) + forward(nose, angle + pose.joints.head.x),
  }
}
