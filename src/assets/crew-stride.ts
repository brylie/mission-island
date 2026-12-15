import { cut, crewLegClothing } from './geometry/crew-clothing.ts'

// A cycle travels the same ground as the host walk. The sole rolls
// heel to toe, the airborne heel folds under the thigh, and the next
// contact lands on the same beat as the footprint and the sound.
const half = 0.5
const pair = 2
const turn = pair * Math.PI
const hip = crewLegClothing.pivot.y
export const thigh = cut.knee
const ankle = cut.ankle
export const shin = hip - ankle - thigh
const length = thigh + shin
const jointMargin = 0.0009
const maxReach = length - jointMargin
const heel = 0.127
const toe = 0.215
const paceScale = 1.53
const weight = 0.007
const spring = 0.043
const swingLift = 0.134
const swingPitch = 0.52
const softLimit = 0.356
const plantedFraction = 0.444
const paceFloor = 0.05
const reachLead = 0.53
const releaseLead = 0.57
export const soleSpacing = cut.stance + crewLegClothing.bootOutsole.contour[0][1] * cut.leg
const hipSway = 0.023
const recovery = 0.195
const follow = 0.65
const flat = () => 0
export type Floor = (side: number, along: number) => number

const unit = (value: number) => Math.min(1, Math.max(0, value))
function ease(t: number) {
  return t * t * (1 + pair * (1 - t))
}

// A rendered frame can land just after contact. Locate the foot
// at the last half-cycle rather than stamping ahead of a running shoe.
export function footPlant(cycle: number, stride: number, span: number) {
  const fall = Math.floor(cycle * pair)
  const reach = Math.min(plantedFraction * span, softLimit)
  const travel = reach * reachLead - span * (cycle - fall * half)
  const along = crewLegClothing.pivot.z + travel * Math.min(1, stride / paceFloor)
  return { side: fall % pair ? soleSpacing : -soleSpacing, along }
}

function step(f: number, span: number, stride: number, side: number, floor: Floor) {
  const support = Math.min(plantedFraction, softLimit / span)
  const amount = unit(stride * paceScale)
  const reach = support * span
  const flight = unit((f - support) / (1 - support))
  const swing = Math.sin(flight * Math.PI)
  const forward = f < support
    ? reach * reachLead - span * f
    : reach * (reachLead - 1 + ease(flight)) - recovery * amount * Math.sin(turn * flight)
  const z = forward * Math.min(1, stride / paceFloor)
  const x = side * soleSpacing
  const at = crewLegClothing.pivot.z + z
  const rise = floor(x, at + toe)
  const fall = floor(x, at - heel)
  const slope = Math.atan2(fall - rise, toe + heel)
  const tilt = slope * (1 - swing) + swingPitch * amount * swing * Math.cos(Math.PI * flight)
  // Estimate the tangent plane from the two shoe samples. When tilted,
  // both ends move forward or back with respect to the ankle.
  const grade = (rise - fall) / (toe + heel)
  const sine = Math.sin(tilt), cosine = Math.cos(tilt)
  const change = grade * (cosine - 1) + sine
  const bottom = Math.max(rise + toe * change, fall - heel * change) - grade * ankle * sine
  const lift = swingLift * swing * swing * amount * (1 + follow * Math.cos(Math.PI * flight))
  const height = bottom + ankle * Math.cos(tilt) + lift
  // Don't extend the shin to reach the ground. Sink into the step
  // until the hip can carry this foot, then rise into recovery.
  const limit = Math.sqrt(Math.max(0, maxReach * maxReach - z * z)) + height - hip
  return { z, tilt, height, limit, contact: f <= support, support }
}

function aim(foot: ReturnType<typeof step>, bob: number) {
  const { z, height, tilt, contact } = foot
  const vertical = Math.min(hip + bob - height, Math.sqrt(Math.max(0, maxReach * maxReach - z * z)))
  const knee = Math.acos(Math.max(-1, Math.min(1, (z * z + vertical * vertical - thigh * thigh - shin * shin) / (pair * shin * thigh))))
  const hipAngle = -Math.atan2(z, vertical) - Math.atan2(shin * Math.sin(knee), thigh + shin * Math.cos(knee))
  return { hip: hipAngle, knee, ankle: tilt - hipAngle - knee, z, contact }
}

export function stridePose(cycle: number, stride: number, span: number, floor: Floor = flat, load = 0) {
  const beat = cycle - Math.floor(cycle)
  const a = step(beat, span, stride, -1, floor)
  const b = step((beat + half) % 1, span, stride, 1, floor)
  const phase = beat % half
  const amount = unit(stride * paceScale)
  const lift = Math.sin(Math.PI * unit((phase - a.support) / (half - a.support)))
  const dip = weight + amount * weight * pair * pair
  const sway = hipSway * Math.cos((beat - a.support * releaseLead) * turn) * amount
  const bob = Math.min(a.limit, b.limit, spring * lift * lift * amount - dip - load)
  return { bob, sway, feet: [aim(a, bob), aim(b, bob)] }
}
