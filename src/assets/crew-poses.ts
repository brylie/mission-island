import { gestureArm, greeting } from './crew-gesture.ts'
import { cradle, playArm, type PlayGrip } from './crew-play.ts'
import { breaststroke, flutterKick } from './crew-surface.ts'
import { surface } from './geometry/crew-surface.ts'
import { barrowLegPose } from '../barrow-gait.ts'
import { strideCycleMetres } from '../island-render-pose.ts'
import { divingKit as lens } from './geometry/crew-dive.ts'
import type { SwimMode } from './crew-dive.ts'
import { waterLevel } from '../terrain.ts'
import type { createCrew } from './crew.ts'
import { organKit } from './geometry/goldfinch.ts'
import { balance as b } from './geometry/crew-balance.ts'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { grasp, hangsOddLoad, type Load } from './crew-grasp.ts'
import { holdBarrow, holdCrate, holdPoint, reachKnob, releaseShoulder, swivelElbow } from './crew-reach.ts'
import { craft } from './geometry/crew-craft.ts'
import { crewLegClothing } from './geometry/crew-clothing.ts'
import type { OddLoad } from '../odd-jobs.ts'
import type { HandGear } from '../rescue-gear.ts'
import { stridePose, type Floor } from './crew-stride.ts'

type Crew = ReturnType<typeof createCrew>

interface Attention {
  floor?: Floor
  extinguisherScale?: number
  bias?: number
  gaze?: number
  talking?: boolean
  interest?: number
  game?: PlayGrip
  stoop?: number
  // Something from an odd job, carried in the right hand.
  oddLoad?: OddLoad
  // Small gear held in the right hand.
  gear?: HandGear
  crank?: { hand: number, age: number, direct: boolean }
}
const halfTurnsPerTurn = 2
const forwardReachPitch = -Math.PI / halfTurnsPerTurn
const half = 0.5
const none: Attention = {}

export function settle(crew: Crew, grip = 1) {
  Object.assign(crew.beat, { strain: 0, interest: 0, talking: false })
  crew.body.rotation.setAll(0)
  crew.pelvis.position.setAll(0)
  for (const [i, leg] of crew.legs.entries()) {
    releaseShoulder(crew.arms[i])
    crew.arms[i].rotation.y = 0
    leg.rotation.y = leg.rotation.z = 0
    leg.position.x = (i ? 1 : -1) * crewLegClothing.pivot.x
    crew.hands[i].rotation.x = 0
    crew.fingers[i].curl(grip, 1)
  }
}

function shoulders(carrying: Load | undefined, turn: number, amount: number, sway: number, wind: number, throwing: boolean, crank: boolean) {
  if (carrying === 'barrow') return { x: 0, y: 0, z: 0, low: 0 }
  if (throwing) return { x: b.box.pitch, y: 0, z: 0, low: 0 }
  if (carrying === 'crate') return { x: b.box.settle - wind * b.box.counter, y: 0, z: -b.box.shift * sway, low: b.box.crouch * (1 - wind) }
  if (carrying === 'line') return { x: b.trace.lean + amount * b.travel.pitch, y: -b.trace.reach, z: b.trace.roll * (1 - sway), low: b.trace.crouch }
  if (crank) return { x: b.crank.lean, y: 0, z: 0, low: b.dip }
  const moving = carrying ? half : 1
  return { x: b.lean * amount, y: -b.twist * turn * moving, z: -b.roll * sway, low: 0 }
}

function hold(crew: Crew, carry: Load | undefined, i: number, arm: number, side: number, elbow: number, wind: number, throwing: boolean) {
  if (throwing) return { arm: b.box.follow, side: b.box.side, elbow: 0 }
  if (carry === 'barrow') return holdBarrow(crew.arms[i], crew.root, i ? 1 : -1)
  if (carry === 'crate') return holdCrate(crew.arms[i], crew.root, i ? 1 : -1, wind)
  if (carry === 'line') return i ? { arm: arm + b.trace.other, side, elbow } : b.trace
  if (carry === 'gear' && i) return b.palm
  if (carry === 'tool' && !i) return { ...b.tool, side: b.tool.inward }
  return { arm, side, elbow }
}

function duck(target: ReturnType<typeof hold>, stoop: number, hand: number) {
  const amount = hand ? stoop * b.stoop.aside : stoop
  const { arm, side, elbow } = target
  return { arm: arm + (b.stoop.arm - arm) * amount, side: side + (b.stoop.side - side) * amount, elbow: elbow + (b.stoop.elbow - elbow) * amount }
}

function gesture(crew: Crew, i: number, target: ReturnType<typeof hold>, reach: number, focus: Attention) {
  if (focus.crank?.hand === i) {
    if (focus.crank.direct) return reachKnob(crew.arms[i], i ? 1 : -1, focus.crank.age, target)
    const turn = focus.crank.age * organKit.crank.rpm
    return { arm: b.crank.arm + b.crank.spin * Math.sin(turn), side: b.crank.side, elbow: b.crank.elbow + b.crank.spin * Math.cos(turn) }
  }
  if (focus.game) return playArm(crew.arms[i], crew.socket, i ? 1 : -1, focus.game) ?? target
  return { arm: target.arm + (forwardReachPitch - target.arm) * reach, side: target.side * (1 - reach), elbow: target.elbow * (1 - reach) }
}

function atEase(carrying: Load | undefined, airborne: boolean, throwing: boolean, focus: Attention) {
  return !carrying && !airborne && !throwing && !focus.crank && !focus.game
}

function gripAt(carrying: Load | undefined, index: number, turning: boolean, reaching: number) {
  if (carrying === 'crate' || reaching > 0) return 0
  if (carrying === 'barrow' || turning) return 1
  if (carrying && Number(carrying === 'gear') === index) return 1
  return craft.palm.loose
}

function gazePitch(airborne: boolean, carrying: Load | undefined) {
  if (airborne) return b.look.air
  if (carrying === 'line') return b.look.rope
  if (carrying === 'crate') return b.look.cargo
  return 0
}

function expressionFor(crew: Crew, carrying: Load | undefined, focus: Attention, winding: number, blend: number) {
  if (focus.game) cradle(crew.socket, crew.body.scaling.y, focus.game)
  const strain = carrying === 'line' ? 1 : carrying === 'crate' ? half + half * winding : 0
  crew.beat.strain += (strain - crew.beat.strain) * blend
  crew.beat.interest += ((focus.interest ?? 0) - crew.beat.interest) * blend
  crew.beat.talking = !!focus.talking
}

function plant(crew: Crew, cycle: number, stride: number, airborne: boolean, carrying: Load | undefined, focus: Attention, low: number, amount: number, idle: number, blend: number) {
  const { pelvis } = crew
  const walk = stridePose(cycle, stride, strideCycleMetres(stride), focus.floor, low, crew.sole())
  const ground = !airborne && carrying !== 'barrow'
  const response = ground && amount > 0 ? 1 : blend
  pelvis.position.y += ((ground ? walk.bob + (focus.bias ?? 0) : 0) - pelvis.position.y) * response
  pelvis.position.x += ((ground ? (carrying === 'crate' ? 0 : walk.sway) + idle * b.idle.shift : 0) - pelvis.position.x) * blend
  return { walk, response }
}

// No idle takes control. A glance and a hand at the temple yield to a step, a wave or any task.
function consider(crew: Crew, free: boolean, amount: number, busy: unknown[]) {
  if (!free || busy.some(Boolean)) return 0
  const p = b.thinking
  const { time, seed } = crew.beat
  const cycle = time * p.pace + (1 + seed) * p.phase + Math.sin(time * p.slow)
  const pulse = Math.max(0, (Math.cos(cycle) - p.delay) / (1 - p.delay))
  return pulse * pulse * (1 - amount)
}

function reflect(crew: Crew, target: ReturnType<typeof gesture>, amount: number) {
  if (!amount) return target
  const mark = Vector3.TransformCoordinates(Vector3.FromArray(b.thinking.temple), crew.head.pivot.computeWorldMatrix(true))
  const pose = holdPoint(crew.arms[1], mark, 1)
  return {
    arm: target.arm + (pose.arm - target.arm) * amount,
    elbow: target.elbow + (pose.elbow - target.elbow) * amount,
    side: target.side + (pose.side - target.side) * amount,
  }
}

function touchdown(crew: Crew, airborne: boolean, blend: number) {
  const pulse = crew.beat
  if (airborne)pulse.air += blend * (1 - pulse.air)
  else if (pulse.air > 0) {
    pulse.landing = pulse.air
    pulse.air = 0
  }
  pulse.landing *= 1 - blend * b.landing.absorb
  return airborne ? 0 : pulse.landing
}

function aimHand(crew: Crew, i: number, focus: Attention, aim: ReturnType<typeof gesture>, blend: number) {
  const sign = i ? 1 : -1
  const arm = crew.arms[i].rotation
  const hand = crew.hands[i].rotation
  const speed = (focus.crank?.direct && focus.crank.hand === i) || (focus.game && !focus.game.released) ? 1 : blend
  arm.z += (sign * aim.side - arm.z) * speed
  arm.x += (aim.arm - arm.x) * speed
  arm.y -= arm.y * speed
  hand.x += ((-aim.elbow) - hand.x) * speed
}

export function poseCrew(crew: Crew, cycle: number, stride: number, airborne: boolean, carrying?: Load, reach = 0, blend = 1, winding = 0, throwing = false, rightHandRaised = false, focus: Attention = none) {
  const phase = cycle * Math.PI * halfTurnsPerTurn
  const amount = Math.min(1, stride * b.travel.speed)
  const turn = Math.cos(phase) * amount
  const shift = Math.sin(phase) * amount
  const pose = shoulders(carrying, turn, amount, shift, winding, throwing, !!focus.crank)
  const { body, pelvis } = crew
  expressionFor(crew, carrying, focus, winding, blend)
  crew.beat.hanging = hangsOddLoad(carrying, focus)
  const stoop = focus.stoop ?? 0
  pose.x += stoop * b.stoop.lean
  pose.low += stoop * b.stoop.low
  pose.z += stoop * b.stoop.roll
  const free = atEase(carrying, airborne, throwing, focus)
  const motion = greeting(crew, pose, free, reach, stoop, rightHandRaised, focus)
  const thought = consider(crew, free, amount, [rightHandRaised, reach, stoop, focus.talking, focus.interest, focus.oddLoad])
  const land = touchdown(crew, airborne, blend)
  pose.x += land * b.landing.lean
  pose.low += land * b.landing.settle
  const idle = free ? (1 - amount) * Math.sin(crew.beat.time * b.idle.beat + crew.beat.seed * b.idle.phase) : 0
  body.rotation.x += (pose.x - body.rotation.x) * blend
  body.rotation.y += (pose.y + idle * b.idle.twist - body.rotation.y) * blend
  body.rotation.z += (pose.z + idle * b.idle.roll - body.rotation.z) * blend
  const look = gazePitch(airborne, carrying)
  crew.look(look + thought * b.thinking.nod - body.rotation.x * b.look.walk, (focus.gaze ?? 0) - thought * b.thinking.glance - body.rotation.y * b.look.spot, -body.rotation.z * half, blend)
  const { walk, response } = plant(crew, cycle, stride, airborne, carrying, focus, pose.low, amount, idle, blend)
  for (const [i, leg] of crew.legs.entries()) {
    const sign = i ? 1 : -1
    releaseShoulder(crew.arms[i])
    leg.rotation.y = leg.rotation.z = 0
    leg.position.x = sign * crewLegClothing.pivot.x - pelvis.position.x
    const foot = airborne
      ? { hip: sign * b.air.hip, knee: b.air.bend, ankle: 0 }
      : carrying === 'barrow' ? { ...barrowLegPose(cycle, i, stride), ankle: 0 } : walk.feet[i]
    leg.rotation.x += (foot.hip - leg.rotation.x) * response
    crew.knees[i](foot.knee, response, foot.ankle)
    const held = grasp(crew.arms[i], crew.root, i, carrying, focus)
    if (held) {
      aimHand(crew, i, focus, held, 1)
      crew.fingers[i].curl(held.curl, 1)
      continue
    }
    const easy = free ? (1 - amount) * sign : 0
    const swing = b.rest.arm + b.rest.easy * easy - sign * turn * b.travel.step + amount * b.travel.trail
    const elbow = b.rest.elbow + (b.rest.change + idle * b.rest.easy) * easy + b.travel.elbow * amount * (1 + sign * turn) * half
    const side = (free ? b.rest.side * (1 - amount) + b.rest.angle * easy : 0) + b.travel.side * amount + idle * sign * b.idle.glance
    const target = airborne && !carrying ? b.air : hold(crew, carrying, i, swing, side, elbow, winding, throwing && !focus.game)
    const task = gesture(crew, i, duck(target, stoop, i), i ? 0 : reach, focus)
    const grip = Math.max(i ? thought * b.thinking.curl : stoop, gripAt(carrying, i, focus.crank?.hand === i, reach))
    const aim = gestureArm(crew, i, motion, reflect(crew, task, i * thought), focus.game ? 0 : grip, blend)
    aimHand(crew, i, focus, aim, blend)
  }
  crew.fitPose()
}

export function poseListener(crew: Crew, blend: number, company: number, speaking = false, cup?: Vector3) {
  const seat = b.bench
  const pause = Math.sin(crew.beat.time * b.idle.beat + crew.beat.seed * b.idle.phase)
  const turn = company * (speaking ? 1 : half + half * pause)
  const settleBack = speaking ? 0 : Math.max(0, pause) * seat.soft
  const lean = seat.lean - settleBack + seat.soft * Math.cos(crew.beat.seed + crew.beat.time * b.idle.beat)
  const swing = seat.swing * Math.sin(crew.beat.time * seat.pace + crew.beat.seed) * (1 - pause) * half
  const { body, pelvis } = crew
  crew.beat.strain = 0
  crew.beat.interest = Math.abs(turn)
  crew.beat.talking = speaking
  body.rotation.x += (lean - body.rotation.x) * blend
  body.rotation.y += (turn * seat.soft - body.rotation.y) * blend
  body.rotation.z += (company * settleBack - body.rotation.z) * blend
  pelvis.position.scaleInPlace(1 - blend)
  crew.look(-lean + seat.soft * pause - (speaking ? seat.glance : 0), turn * seat.listen, -seat.soft * turn, blend)
  for (const [i, leg] of crew.legs.entries()) {
    const sign = i ? 1 : -1
    leg.rotation.y = leg.rotation.z = 0
    leg.position.x = sign * (crewLegClothing.pivot.x - seat.gather) - pelvis.position.x
    leg.rotation.x += (seat.thigh - leg.rotation.x) * blend
    crew.knees[i](seat.bend + sign * swing, blend, seat.angle)
    const arm = crew.arms[i].rotation
    const hand = crew.hands[i].rotation
    const [x, y, z] = seat.rest
    const rest = new Vector3(x * sign, y, z + swing * seat.soft * sign)
    const raised = i ? cup : undefined
    const target = raised ?? Vector3.TransformCoordinates(rest, pelvis.computeWorldMatrix(true))
    const lap = holdPoint(crew.arms[i], target, sign)
    const from = arm.clone()
    arm.set(lap.arm, 0, sign * lap.side)
    if (raised) swivelElbow(crew.arms[i], target, sign * seat.sipSwivel)
    Vector3.LerpToRef(from, arm, blend, arm)
    const gesture = speaking && !i ? seat.gesture * (1 + pause) : 0
    hand.x += (-lap.elbow - gesture - hand.x) * blend
    crew.fingers[i].curl(raised ? 1 : seat.curl, blend)
  }
  crew.fitPose()
}

const swimmerDepth = 1.318
const toeClearance = 0.045
const swimBobHeight = 0.046

function glide(crew: Crew, time: number, speed: number, blend: number, mode: SwimMode) {
  const { arm } = lens
  const phase = time * Math.PI * halfTurnsPerTurn / surface.seconds
  const roll = speed * b.water.rotation * Math.sin(phase)
  crew.root.rotation.x = lens.turn
  crew.pelvis.position.y = -lens.centre
  crew.body.rotation.z = roll
  crew.body.rotation.y = -roll * half
  crew.look(-lens.neck + lens.glance * Math.sin(phase * half), lens.glance * Math.cos(phase * half), -roll * half, blend)
  for (const [i, upper] of crew.arms.entries()) {
    const side = i ? 1 : -1
    const gathering = half * (1 - side * Math.cos(phase))
    const pull = gathering * speed
    const pitch = -arm.reach + arm.pull * pull
    const spread = side * (arm.angle + arm.span * pull + arm.rest * (1 - speed))
    upper.rotation.x += (pitch - upper.rotation.x) * blend
    upper.rotation.z += (spread - upper.rotation.z) * blend
    crew.hands[i].rotation.x = -arm.elbow * Math.sin(gathering * Math.PI)
    const kick = flutterKick(phase * halfTurnsPerTurn, speed, side, mode)
    crew.legs[i].rotation.x = kick.hip
    crew.knees[i](kick.knee, blend, kick.ankle)
  }
}

export function poseSwimming(crew: Crew, time: number, speed: number, blend = 1, mode?: SwimMode, hauling = false) {
  swim(crew, time, speed, blend, mode)
  if (hauling) {
    const arm = crew.arms[0]
    const { pitch, paddle, elbow, angle, shift } = lens.grip
    const brace = mode ? pitch : paddle
    arm.rotation.x += (brace + speed * shift * Math.cos(time) - arm.rotation.x) * blend
    arm.rotation.z += (angle - arm.rotation.z) * blend
    crew.hands[0].rotation.x = elbow
    crew.fingers[0].curl(1, 1)
  }
  crew.fitPose(mode)
}

function swim(crew: Crew, time: number, speed: number, blend: number, mode?: SwimMode) {
  settle(crew, 0)
  if (mode) return glide(crew, time, speed, blend, mode)
  const stroke = time * Math.PI * halfTurnsPerTurn / surface.seconds
  const moving = breaststroke(time)
  const mix = (tread: number, travel: number) => tread + (travel - tread) * speed
  crew.root.rotation.x = 0
  crew.body.rotation.x = mix(surface.swimPitch, moving.lean)
  crew.pelvis.position.y = moving.rise * speed
  const roll = b.water.rotation * b.water.calm * Math.sin(stroke)
  crew.body.rotation.z = roll
  crew.body.rotation.y = b.water.shift * (1 - speed) * Math.cos(stroke)
  crew.look(-crew.body.rotation.x * surface.counter, surface.swimLookYaw * Math.sin(stroke * b.water.glance), -roll * half, blend)
  for (const [i, arm] of crew.arms.entries()) {
    const side = i ? 1 : -1
    const beat = stroke + side * b.water.turn
    const gathering = half * (1 - Math.cos(beat))
    crew.hands[i].rotation.x = -mix(b.water.bend + b.water.curl * gathering - b.water.stroke * Math.sin(beat), moving.elbow)
    crew.fingers[i].curl(b.water.hand * gathering, 1)
    const reach = mix(surface.swimArmPitch - Math.cos(beat) * surface.swimReachBase, moving.arm)
    const sweep = side * mix(surface.swimSweepBase + surface.letGo + Math.sin(beat) * surface.swimSweepVariation, moving.side)
    arm.rotation.x += (reach - arm.rotation.x) * blend
    arm.rotation.z += (sweep - arm.rotation.z) * blend
    const hip = surface.swimHipPitch - gathering * surface.swimHipKick + side * (surface.swimHipAlternate + surface.scull) * Math.sin(stroke)
    const knee = surface.swimKneeBend + gathering * surface.swimKneeKick + surface.scull + side * surface.letGo * Math.sin(stroke)
    crew.legs[i].rotation.set(mix(hip, moving.hip), side * moving.turn * speed, side * moving.spread * speed)
    crew.knees[i](mix(knee, moving.bend), 1, moving.ankle * speed)
  }
}

export function swimmingHeight(time: number, level: number = waterLevel, under?: number, floor = -Infinity) {
  const centre = level - (under === undefined ? swimmerDepth : lens.rise + under)
  const bob = swimBobHeight * Math.sin(time * Math.PI * halfTurnsPerTurn / surface.seconds)
  return Math.max(floor + toeClearance, centre + bob)
}

const fishingLookPitch = 0.10
const paddlingLookPitch = 0.055
const paddlingLookPitchStroke = 0.035
const fishingLookYaw = 0.15
const paddlingLookYawStroke = 0.07
const seatedKneeBend = 1.05
const seatedHipPitch = -1.27
const outerPaddleArmRoll = 0.38
const innerPaddleArmRoll = 0.58
const outerFishingArmPitch = -1.39
const innerFishingArmPitch = -1.07
const outerPaddleArmPitch = -0.7
const innerPaddleArmPitch = -1.6
const outerPaddleStrokeScale = 0.60
const innerPaddleStrokeScale = 0.2

export function poseSkiffCrew(crew: Crew, stroke: number, side: number, fishing: boolean, blend: number) {
  settle(crew)
  crew.look(fishing ? fishingLookPitch : paddlingLookPitch + stroke * paddlingLookPitchStroke, side * (fishing ? fishingLookYaw : paddlingLookYawStroke * stroke), 0, blend)
  for (const [i, leg] of crew.legs.entries()) {
    crew.knees[i](seatedKneeBend, blend)
    leg.rotation.x += (seatedHipPitch - leg.rotation.x) * blend
    const arm = crew.arms[i]
    const outerArm = i === (side < 0 ? 0 : 1)
    const across = fishing ? 0 : side * (outerArm ? outerPaddleArmRoll : innerPaddleArmRoll)
    arm.rotation.z += (across - arm.rotation.z) * blend
    const pose = fishing
      ? outerArm ? outerFishingArmPitch : innerFishingArmPitch
      : outerArm ? outerPaddleArmPitch + stroke * outerPaddleStrokeScale : innerPaddleArmPitch + stroke * innerPaddleStrokeScale
    arm.rotation.x += (pose - arm.rotation.x) * blend
  }
  crew.fitPose()
}
