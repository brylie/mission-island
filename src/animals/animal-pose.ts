import { animalBehaviors, animalModels, type AnimalId, type AnimalLeg, type AnimalModel } from './animal-catalog.ts'
import type { AnimalClip, Channel, GaitClip, JointClip, LegClip } from '../assets/recipes/animal-motion.ts'
import { smoothstep } from '../math/smoothstep.ts'

// Samples a clip into joint rotations (docs/craft/animal-kit.md). Pure: no scene, no clock of its own.

export interface JointPose { x: number, y: number, z: number }
export interface AnimalPose {
  lift: number
  pitch: number
  roll: number
  speed: number
  joints: Record<string, JointPose>
}

export const animalSides = [['left', -1], ['right', 1]] as const
export const sideKey = (joint: string, side: string) => joint + '.' + side

const half = 0.5
const fullTurn = Math.PI + Math.PI
const reachMargin = 0.999
// A leg eases into full stretch over this share of its length, so the knee does not snap straight.
const reachSoftness = 0.02
const restingGait: GaitClip = { stepM: 0, duty: 1, liftM: 0 }
const verticalAxis = 1
const forwardAxis = 2

const model = (id: AnimalId): AnimalModel => animalModels[id]
export const animalClips = (id: AnimalId): Readonly<Record<string, AnimalClip>> => animalBehaviors[id].clips

function channel(value: Channel | undefined, turns: number) {
  if (!value) return 0
  const [bias, swing = 0, phase = 0, cycles = 1] = value
  return bias + swing * Math.sin(fullTurn * (cycles * turns + phase))
}

function jointPose(clip: JointClip | undefined, turns: number, side: number): JointPose {
  const at = turns + (side < 0 ? clip?.sidePhaseTurns ?? 0 : 0)
  return { x: channel(clip?.x, at), y: side * channel(clip?.y, at), z: side * channel(clip?.z, at) }
}

const wrap = (turns: number) => turns - Math.floor(turns)

// Where a foot is in its cycle: ahead of or behind its rest spot along the body, and how high.
function footAt(gait: GaitClip, phase: number) {
  if (phase < gait.duty) return { z: gait.stepM * (half - phase / gait.duty), y: 0 }
  const swing = (phase - gait.duty) / (1 - gait.duty)
  return { z: gait.stepM * (smoothstep(swing) - half), y: gait.liftM * Math.sin(Math.PI * swing) }
}

// Two-bone leg in the animal's side view: turns a hip and a foot position into upper and lower rotations.
export function solveLeg(leg: AnimalLeg, hip: { y: number, z: number }, foot: { y: number, z: number }, bodyPitch: number) {
  const { upperM, lowerM, bend } = leg
  const dy = hip.y - foot.y, dz = foot.z - hip.z
  const longest = (upperM + lowerM) * reachMargin, ease = (upperM + lowerM) * reachSoftness
  const eased = longest - ease * Math.log1p(Math.exp((longest - Math.hypot(dy, dz)) / ease))
  const reach = Math.max(Math.abs(upperM - lowerM) / reachMargin, eased)
  const toFoot = Math.atan2(dz, dy)
  const atHip = Math.acos((upperM * upperM + reach * reach - lowerM * lowerM) / (upperM * reach + upperM * reach))
  const atKnee = Math.acos((upperM * upperM + lowerM * lowerM - reach * reach) / (upperM * lowerM + upperM * lowerM))
  return { upper: -(toFoot + bend * atHip) - bodyPitch, lower: bend * (Math.PI - atKnee) }
}

function plantLegs(id: AnimalId, clip: AnimalClip, turns: number, root: { lift: number, pitch: number }, joints: Record<string, JointPose>) {
  const { joints: rig, legs } = model(id)
  const gait = clip.gait ?? restingGait
  const sin = Math.sin(root.pitch), cos = Math.cos(root.pitch)
  for (const [name, timing] of Object.entries<LegClip>(clip.legs ?? {})) {
    const leg = legs[name]
    const pivot = rig[leg.upper].pivot
    const hip = {
      y: rig.body.pivot[verticalAxis] + root.lift + pivot[verticalAxis] * cos - pivot[forwardAxis] * sin,
      z: pivot[verticalAxis] * sin + pivot[forwardAxis] * cos,
    }
    for (const [side, sign] of animalSides) {
      const phase = wrap(turns + timing.phaseTurns + (sign < 0 ? timing.sidePhaseTurns : 0))
      const step = footAt(gait, phase)
      const solved = solveLeg(leg, hip, { y: step.y, z: pivot[forwardAxis] + (timing.restZM ?? 0) + step.z }, root.pitch)
      joints[sideKey(leg.upper, side)].x += solved.upper
      joints[sideKey(leg.lower, side)].x += solved.lower
    }
  }
}

export function clipSpeed(clip: AnimalClip) {
  return clip.gait ? clip.gait.stepM / (clip.gait.duty * clip.cycleS) : clip.speedMps ?? 0
}

export function clipPose(id: AnimalId, clipName: string, time: number): AnimalPose {
  const clip = animalClips(id)[clipName]
  const turns = time / clip.cycleS
  const root = { lift: channel(clip.root?.lift, turns), pitch: channel(clip.root?.pitch, turns), roll: channel(clip.root?.roll, turns) }
  const joints: Record<string, JointPose> = {}
  for (const [name, joint] of Object.entries(model(id).joints)) {
    const motion = clip.joints?.[name]
    if (!joint.mirrored) joints[name] = jointPose(motion, turns, 1)
    else for (const [side, sign] of animalSides) joints[sideKey(name, side)] = jointPose(motion, turns, sign)
  }
  plantLegs(id, clip, turns, root, joints)
  return { ...root, speed: clipSpeed(clip), joints }
}

const mix = (from: number, to: number, weight: number) => from + (to - from) * weight

// Cross-fades two poses of the same animal. `weight` 0 is all `from`, 1 is all `to`.
export function blendPose(from: AnimalPose, to: AnimalPose, weight: number): AnimalPose {
  if (weight >= 1) return to
  const joints: Record<string, JointPose> = {}
  for (const [name, target] of Object.entries(to.joints)) {
    const source = from.joints[name]
    joints[name] = { x: mix(source.x, target.x, weight), y: mix(source.y, target.y, weight), z: mix(source.z, target.z, weight) }
  }
  return {
    lift: mix(from.lift, to.lift, weight),
    pitch: mix(from.pitch, to.pitch, weight),
    roll: mix(from.roll, to.roll, weight),
    speed: mix(from.speed, to.speed, weight),
    joints,
  }
}

// Where a pose puts a foot, in the animal's side view: the check that a planted foot stays planted.
export function footPosition(id: AnimalId, legName: string, side: 'left' | 'right', pose: AnimalPose) {
  const { joints: rig, legs } = model(id)
  const leg: AnimalLeg = legs[legName]
  const pivot = rig[leg.upper].pivot
  const sin = Math.sin(pose.pitch), cos = Math.cos(pose.pitch)
  const upper = pose.pitch + pose.joints[sideKey(leg.upper, side)].x
  const lower = upper + pose.joints[sideKey(leg.lower, side)].x
  return {
    y: rig.body.pivot[verticalAxis] + pose.lift + pivot[verticalAxis] * cos - pivot[forwardAxis] * sin - leg.upperM * Math.cos(upper) - leg.lowerM * Math.cos(lower),
    z: pivot[verticalAxis] * sin + pivot[forwardAxis] * cos - leg.upperM * Math.sin(upper) - leg.lowerM * Math.sin(lower),
  }
}
