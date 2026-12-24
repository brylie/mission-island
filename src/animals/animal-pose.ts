import { animalBehaviors, animalModels, type AnimalId, type AnimalLeg, type AnimalModel } from './animal-catalog.ts'
import type { AnimalClip, Channel, GaitClip, JointClip, LegClip } from '../assets/recipes/animal-motion.ts'
import { smoothstep } from '../math/smoothstep.ts'

// Samples a clip into joint rotations (docs/craft/animal-kit.md). Pure: no scene, no clock of its own.

export interface JointPose { x: number, y: number, z: number }
export interface AnimalPose {
  lid?: number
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
const pawRelease = 1.24
const supportReach = 0.979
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
export function footAt(gait: GaitClip, phase: number, reach: number) {
  if (phase < gait.duty) return { z: gait.stepM * (half - phase / gait.duty), y: 0 }
  const swing = (phase - gait.duty) / (1 - gait.duty)
  const apex = Math.sin(Math.PI * swing)
  // Carry the leg backwards through toe-off and begin the return stroke
  // before landing. Bound the kick by the length of the folded leg.
  const trail = Math.min(reach, gait.stepM * (1 - gait.duty) / gait.duty)
  const sweep = trail * swing * (1 - swing) * (1 - swing - swing)
  return { z: gait.stepM * (smoothstep(swing) - half) - sweep, y: gait.liftM * apex }
}

const foldingShare = 0.46
const straightMargin = 0.998
const foldedTurn = 1.297
function angle(a: number, b: number, across: number) {
  if (!a || !b) return 0
  const ratio = (a * a + b * b - across * across) / (a * b + a * b)
  return Math.acos(Math.max(-1, Math.min(1, ratio)))
}

// First locate the wrist or hock from the sole. Fold the upper portion
// back the other way at the elbow or stifle. As weight comes down this
// takes excess reach out of the limb instead of pushing the knee out.
function fold(leg: AnimalLeg, middleM: number, down: number, forward: number, pitch: number) {
  const { bend, upperM, lowerM } = leg
  const shoulder = upperM - middleM
  const distance = Math.hypot(down, forward)
  const extension = distance / (upperM + lowerM)
  const upperFlex = Math.max(0, extension + extension - 1)
  const share = foldingShare + ((leg.flex ?? foldingShare) - foldingShare) * upperFlex
  const chord = upperM * Math.min(straightMargin, 1 - share * (1 - extension))
  const tilt = bend * angle(lowerM, distance, chord) - Math.atan2(forward, down)
  const last = Math.max(-foldedTurn, Math.min(foldedTurn, tilt))
  const y = down - lowerM * Math.cos(last), z = forward + lowerM * Math.sin(last)
  const span = Math.hypot(y, z)
  const first = bend * angle(shoulder, span, middleM) - Math.atan2(z, y)
  const middle = -bend * (Math.PI - angle(shoulder, middleM, span))
  return { upper: first - pitch, middle, lower: last - first - middle }
}

export function solveLeg(leg: AnimalLeg, hip: { y: number, z: number }, foot: { y: number, z: number }, bodyPitch: number) {
  const { upperM, lowerM, bend } = leg
  const dy = hip.y - foot.y, dz = foot.z - hip.z
  if (leg.middleM) return fold(leg, leg.middleM, dy, dz, bodyPitch)
  const longest = (upperM + lowerM) * reachMargin, ease = (upperM + lowerM) * reachSoftness
  const eased = longest - ease * Math.log1p(Math.exp((longest - Math.hypot(dy, dz)) / ease))
  const reach = Math.max(Math.abs(upperM - lowerM) / reachMargin, eased)
  const toFoot = Math.atan2(dz, dy)
  const atHip = Math.acos((upperM * upperM + reach * reach - lowerM * lowerM) / (upperM * reach + upperM * reach))
  const atKnee = Math.acos((upperM * upperM + lowerM * lowerM - reach * reach) / (upperM * lowerM + upperM * lowerM))
  return { upper: -(toFoot + bend * atHip) - bodyPitch, middle: 0, lower: bend * (Math.PI - atKnee) }
}

function plantLegs(id: AnimalId, clip: AnimalClip, turns: number, root: { lift: number, pitch: number }, joints: Record<string, JointPose>) {
  const { joints: rig, legs, coat } = model(id)
  const gait = clip.gait ?? restingGait
  const sin = Math.sin(root.pitch), cos = Math.cos(root.pitch)
  const targets = []
  for (const [name, timing] of Object.entries<LegClip>(clip.legs ?? {})) {
    const leg = legs[name]
    const pivot = rig[leg.upper].pivot
    const hip = {
      y: rig.body.pivot[verticalAxis] + root.lift + pivot[verticalAxis] * cos - pivot[forwardAxis] * sin,
      z: pivot[verticalAxis] * sin + pivot[forwardAxis] * cos,
    }
    for (const [side, sign] of animalSides) {
      const phase = wrap(turns + timing.phaseTurns + (sign < 0 ? timing.sidePhaseTurns : 0))
      const length = leg.upperM + leg.lowerM
      const step = footAt(gait, phase, coat ? length : 0)
      const foot = { y: step.y, z: pivot[forwardAxis] + (timing.restZM ?? 0) + sign * (timing.staggerM ?? 0) + step.z }
      targets.push({ name, leg, side, hip, foot, phase })
    }
  }
  const start = root.lift
  if (coat) {
    for (const { leg, hip, foot } of targets) {
      const length = (leg.upperM + leg.lowerM) * supportReach
      const dz = hip.z - foot.z
      root.lift = Math.min(root.lift, start + foot.y + Math.sqrt(Math.max(0, length * length - dz * dz)) - hip.y)
    }
  }
  for (const { name, leg, side, hip, foot, phase } of targets) {
    const solved = solveLeg(leg, { y: hip.y + root.lift - start, z: hip.z }, foot, root.pitch)
    joints[sideKey(leg.upper, side)].x += solved.upper
    if (leg.middle) joints[sideKey(leg.middle, side)].x += solved.middle
    joints[sideKey(leg.lower, side)].x += solved.lower
    const sole = joints[sideKey(name + 'Foot', side)]
    if (sole) {
      const swing = phase < gait.duty ? 0 : (phase - gait.duty) / (1 - gait.duty)
      const flex = Math.sin(Math.PI * swing) * Math.max(0, 1 - swing - swing)
      const clearance = Math.atan2(foot.y, leg.padM ?? 0)
      sole.x += Math.min(pawRelease * flex, clearance) - solved.upper - solved.middle - solved.lower - root.pitch
    }
  }
}

export function clipSpeed(clip: AnimalClip) {
  return clip.gait ? clip.gait.stepM / (clip.gait.duty * clip.cycleS) : clip.speedMps ?? 0
}

const blinkPeriod = 4.81
const blinkOffset = 1.68
const blinkDrift = 0.63
const blinkRate = 0.54
const blinkSpan = 0.102
function closed(time: number) {
  const turn = (time + blinkOffset + blinkDrift * Math.sin(time * blinkRate)) / blinkPeriod
  return smoothstep(1 - Math.abs(turn - Math.round(turn)) * blinkPeriod / blinkSpan)
}

const witherTurn = 0.202
const collarTurn = 0.568
const napeTurn = 0.907

// Roll the skin over the shoulder, preserving each cross section.
// The head and the rest of the neck still rotate on a fixed lever.
export function settleRuff(joints: AnimalPose['joints']) {
  const { neck, withers, collar, nape } = joints
  withers.x = neck.x * witherTurn
  withers.y = neck.y * witherTurn
  collar.x = neck.x * collarTurn
  collar.y = neck.y * collarTurn
  nape.x = neck.x * napeTurn
  nape.y = neck.y * napeTurn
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
  if (id === 'roe-deer') settleRuff(joints)
  plantLegs(id, clip, turns, root, joints)
  const pose: AnimalPose = { ...root, speed: clipSpeed(clip), joints }
  if (joints.eyes) pose.lid = clip.restEyes ?? closed(time)
  return pose
}

const mix = (from: number, to: number, weight: number) => from + (to - from) * weight

// Blending joint angles alone takes a short cut through the ground when
// a curled animal stands. Blend the anchors, then fold to those anchors.
function replant(id: AnimalId, pose: AnimalPose, from: AnimalPose, to: AnimalPose, weight: number) {
  const { legs, joints } = model(id)
  const sin = Math.sin(pose.pitch), cos = Math.cos(pose.pitch)
  for (const [name, leg] of Object.entries(legs)) {
    const [, up, forward] = joints[leg.upper].pivot
    const hip = {
      y: joints.body.pivot[verticalAxis] + pose.lift + up * cos - forward * sin,
      z: up * sin + forward * cos,
    }
    for (const [side] of animalSides) {
      const first = footPosition(id, name, side, from)
      const last = footPosition(id, name, side, to)
      const target = { y: mix(first.y, last.y, weight), z: mix(first.z, last.z, weight) }
      const solved = solveLeg(leg, hip, target, pose.pitch)
      const upper = pose.joints[sideKey(leg.upper, side)]
      const middle = leg.middle && pose.joints[sideKey(leg.middle, side)]
      const lower = pose.joints[sideKey(leg.lower, side)]
      const sole = pose.joints[sideKey(name + 'Foot', side)]
      const angle = ({ joints }: AnimalPose) => joints[sideKey(leg.upper, side)].x
        + (leg.middle ? joints[sideKey(leg.middle, side)].x : 0)
        + joints[sideKey(leg.lower, side)].x + joints[sideKey(name + 'Foot', side)].x
      const sweep = mix(angle(from), angle(to), weight)
      upper.x = solved.upper
      if (middle) middle.x = solved.middle
      lower.x = solved.lower
      sole.x = sweep - solved.upper - solved.middle - solved.lower
    }
  }
}

// Cross-fades two poses of the same animal. `weight` 0 is all `from`, 1 is all `to`.
export function blendPose(id: AnimalId, from: AnimalPose, to: AnimalPose, weight: number, support = weight): AnimalPose {
  if (weight >= 1) return to
  const joints: Record<string, JointPose> = {}
  for (const [name, target] of Object.entries(to.joints)) {
    const source = from.joints[name]
    joints[name] = { x: mix(source.x, target.x, weight), y: mix(source.y, target.y, weight), z: mix(source.z, target.z, weight) }
  }
  const pose = {
    ...(to.lid === undefined ? {} : { lid: mix(from.lid ?? 0, to.lid, weight) }),
    lift: mix(from.lift, to.lift, support),
    pitch: mix(from.pitch, to.pitch, support),
    roll: mix(from.roll, to.roll, support),
    speed: mix(from.speed, to.speed, support),
    joints,
  }
  if (model(id).coat) replant(id, pose, from, to, support)
  return pose
}

// Where a pose puts a foot, in the animal's side view: the check that a planted foot stays planted.
export function footPosition(id: AnimalId, legName: string, side: 'left' | 'right', pose: AnimalPose) {
  const { joints: rig, legs } = model(id)
  const leg: AnimalLeg = legs[legName]
  const pivot = rig[leg.upper].pivot
  const sin = Math.sin(pose.pitch), cos = Math.cos(pose.pitch)
  const upper = pose.pitch + pose.joints[sideKey(leg.upper, side)].x
  const mid = leg.middleM ?? 0
  const elbow = leg.middle ? upper + pose.joints[sideKey(leg.middle, side)].x : upper
  const lower = elbow + pose.joints[sideKey(leg.lower, side)].x
  return {
    y: rig.body.pivot[verticalAxis] + pose.lift + pivot[verticalAxis] * cos - pivot[forwardAxis] * sin - (leg.upperM - mid) * Math.cos(upper) - mid * Math.cos(elbow) - leg.lowerM * Math.cos(lower),
    z: pivot[verticalAxis] * sin + pivot[forwardAxis] * cos - (leg.upperM - mid) * Math.sin(upper) - mid * Math.sin(elbow) - leg.lowerM * Math.sin(lower),
  }
}
