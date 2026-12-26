import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { OddLoad } from '../odd-jobs.ts'
import type { createCrewHead } from './crew-head'
import { smoothstep } from '../math/smoothstep.ts'
import { rise } from './geometry/crew-clothing.ts'
import { crewFace, crewHeadFit, expressions as e } from './geometry/crew-face.ts'
import { fitting } from './geometry/face-features.ts'

export const expressionNames = {
  auto: 'Automatic',
  rest: 'At rest',
  smile: 'Smile',
  shy: 'Shy',
  curious: 'Curious',
  focus: 'Focused',
  concern: 'Concerned',
  surprise: 'Surprised',
  squint: 'Sun squint',
  scrunch: 'Scrunch',
  talk: 'Talking',
  blink: 'Blink',
  wink: 'Wink',
} as const
export type FaceExpression = keyof typeof expressionNames

export function readExpression(value: unknown): FaceExpression {
  return typeof value === 'string' && Object.hasOwn(expressionNames, value) ? value as FaceExpression : 'auto'
}

type Head = ReturnType<typeof createCrewHead>
type Beat = {
  time: number
  seed: number
  lids: number
  brow: number
  interest: number
  strain: number
  sunGlare: number
  talking: boolean
  shySince?: number
  canWave: boolean
  // The odd-job load in the right fist. The view draws that load and no other.
  hanging: OddLoad | undefined
  expression: FaceExpression
}
const half = 0.5
const m = fitting.motion
const a = fitting.attention
const g = fitting.gesture
const clamp = (x: number) => Math.min(1, Math.max(0, x))

// A short glance starts with the eyes. After the lead time the head
// follows in the same direction, easing to rest between changes of focus.
// A deliberate look, work or swimming already supplies most of the motion.
function headGesture(beat: Beat, yaw: number, nod: number, roll: number) {
  const freedom = (1 - clamp(beat.strain)) * clamp(1 - g.divert * (Math.abs(nod) + Math.abs(roll)))
  const target = Math.sin((beat.time - g.lag) * e.glance.rate + beat.seed)
  const pause = clamp((Math.abs(target) - g.notice) / (1 - g.notice))
  const turn = freedom * target * pause * pause * (1 - clamp(beat.interest + Math.abs(yaw)))
  const listening = Math.max(0, Math.sin(beat.time * e.breath.look + beat.seed))
  const cant = freedom * beat.interest * listening * listening
  return {
    yaw: turn * g.yaw,
    roll: -turn * g.tip - cant * g.listen * Math.cos(beat.time * e.breath.look * half + beat.seed),
    pitch: -Math.abs(turn) * g.rise,
  }
}

const shy = crewFace.shy
const sides = 2

function pulse(t: number, [start, rise, fall, end]: readonly number[]) {
  return smoothstep((t - start) / (rise - start)) * smoothstep((end - t) / (end - fall))
}

// The glance leads, the cheeks warm slowly and the smile lingers as the
// eyes come back up. Only an explicit preview repeats on the study clock.
function shyGesture(beat: Beat) {
  const age = beat.time - (beat.shySince ?? 0)
  const time = beat.expression === 'shy' ? age % shy.pause : age
  const side = beat.seed % sides ? -1 : 1
  const t = side > 0 ? time : time - shy.delay
  return {
    glance: pulse(t, shy.glance),
    dip: pulse(t, shy.dip),
    grin: pulse(t, shy.grin),
    warmth: pulse(time, shy.warmth),
    side,
  }
}

// Preview poses are absolute so a scrub gives the same result in either direction.
function basePose(beat: Beat, yaw: number, nod: number, voice: number) {
  const { time, seed, expression: pose } = beat
  const auto = pose === 'auto'
  const interest = auto ? beat.interest : 0
  const strain = auto ? beat.strain : 0
  const concern = pose === 'concern' ? 1 : 0
  const listen = auto ? half + half * Math.cos(time * e.focus.rate + seed) : half
  const accent = auto ? Math.sin(time * e.voice.pause + seed) : 0
  const articulation = half + half * Math.cos(time * e.voice.beat + accent)
  const speech = auto ? voice * clamp(half + accent) : Number(pose === 'talk')
  const jaw = speech * articulation
  const mood = m.smile * interest * listen - m.press * strain + m.animate * accent * speech
  const smile = auto ? mood : Number(pose === 'smile') + Number(pose === 'wink') * m.wink + concern * m.concern
  const glare = auto ? clamp(beat.sunGlare) : Number(pose === 'squint')
  const scrunch = auto ? strain * fitting.scrunch.effort : Number(pose === 'scrunch')
  const focus = auto ? strain : Number(pose === 'focus') + scrunch * fitting.scrunch.brow
  const curious = Number(pose === 'curious')
  const surprise = Number(pose === 'surprise')
  const glance = Math.sin(time * e.glance.rate + seed)
  const dart = Math.tanh(glance * e.glance.rateOfTurn) * e.glance.shift
  const phase = (time + e.blink.offset + seed * e.blink.phase) % (e.blink.interval + seed * e.blink.change)
  const distance = Math.abs(phase - e.blink.half) / e.blink.half
  const blink = clamp((distance - e.blink.closed) / (1 - e.blink.closed))
  const wake = e.focus.rest + interest * e.focus.wake - e.focus.squint * strain + listen * e.focus.curiosity
  const opening = beat.lids * (auto ? blink * wake : Number(pose !== 'blink')) * (1 - m.squint * Math.max(0, smile))
  const lift = beat.brow * (e.focus.lift * (interest + jaw + Number(pose === 'wink')) + a.idle * Number(auto))
  const attentive = opening * (1 - Math.max(glare * fitting.glare.squint, scrunch * fitting.scrunch.squint)) * (1 + surprise * a.alert - Number(pose === 'focus') * a.narrow)
  const lead = curious + interest * listen
  const raised = a.lift * surprise - fitting.glare.shade * glare
  const inner = concern * m.inner - focus * a.pinch - glare * fitting.glare.pinch
  return {
    warmth: 0,
    turn: 0,
    cant: 0,
    jaw,
    smile,
    pucker: jaw * (half + half * Math.cos(time * e.voice.pause)),
    pitch: auto ? accent * (voice * e.voice.nod + (1 - voice) * e.voice.listen * interest) : 0,
    gazeX: auto ? Math.min(e.glance.limit, Math.max(-e.glance.limit, dart * (1 - interest) + yaw * e.glance.follow)) : curious * a.glance,
    gazeY: auto ? -nod * e.glance.tilt - strain * e.glance.strain : (curious - focus) * a.tilt,
    left: pose === 'wink' ? 0 : attentive * (1 - curious * m.squint),
    right: attentive * (1 + lead * m.squint),
    inner,
    glare,
    scrunch,
    draw: a.draw * Math.max(focus, glare * half),
    leftLift: raised + lift * (1 - listen) - curious * e.focus.lift,
    rightLift: raised + lift * listen + lead * e.focus.knit,
  }
}

export function facePose(beat: Beat, yaw: number, nod: number, voice: number) {
  const pose = basePose(beat, yaw, nod, voice)
  if (beat.expression !== 'shy' && !(beat.expression === 'auto' && beat.shySince !== undefined)) return pose
  const { glance, dip, grin, warmth, side } = shyGesture(beat)
  pose.gazeX += (side * shy.gazeX - pose.gazeX) * glance
  pose.gazeY += (shy.gazeY - pose.gazeY) * glance
  pose.left *= 1 - shy.lids * glance
  pose.right *= 1 - shy.lids * glance
  pose.inner += shy.brow * dip
  pose.rightLift += side * shy.lift * dip
  pose.smile += (shy.smile - pose.smile) * grin
  pose.pitch += shy.pitch * dip
  pose.turn = shy.yaw * side * dip
  pose.cant = shy.cant * side * dip
  pose.warmth = warmth
  return pose
}

export function expression(head: Head, body: TransformNode, id: number) {
  const beat: Beat & { air: number, landing: number } = {
    air: 0,
    landing: 0,
    time: 0,
    seed: id,
    lids: 1,
    brow: 1,
    interest: 0,
    strain: 0,
    sunGlare: 0,
    talking: false,
    canWave: false,
    hanging: undefined,
    expression: 'auto',
  }
  let lookDown = 0, lookSide = 0, headRoll = 0, breathPitch = 0, idleYaw = 0, voice = 0
  let idleRoll = 0
  function rotate() {
    head.pivot.rotation.set(lookDown + breathPitch, lookSide + idleYaw, headRoll + idleRoll)
  }
  function look(pitch: number, yaw: number, roll: number, blend: number) {
    lookDown += (pitch - lookDown) * blend
    lookSide += (yaw - lookSide) * blend
    headRoll += (roll - headRoll) * blend
    rotate()
  }
  function blink(time: number) {
    const elapsed = Math.max(0, time - beat.time)
    voice += (Number(beat.talking) - voice) * (1 - Math.exp(-elapsed * m.response))
    beat.time = time
    const auto = beat.expression === 'auto'
    const breath = auto ? Math.sin(time * e.breath.speed + beat.seed * e.breath.phase) : 0
    body.position.y = rise + e.breath.travel * breath
    head.pivot.position.y = crewHeadFit.position[1] + e.breath.travel * breath
    const pose = facePose(beat, lookSide, lookDown, voice)
    const gesture = auto ? headGesture(beat, lookSide, lookDown, headRoll) : undefined
    breathPitch = e.breath.nod * breath + pose.pitch + (gesture?.pitch ?? 0)
    idleYaw = pose.turn + (gesture?.yaw ?? 0)
    idleRoll = pose.cant + (gesture?.roll ?? 0)
    rotate()
    head.blush(pose.warmth)
    head.features.animate(pose)
  }
  return { beat, look, blink }
}
