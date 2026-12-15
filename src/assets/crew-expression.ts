import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { CrewAppearance } from '../crew-appearance'
import type { createCrewHead } from './crew-head'
import { rise } from './geometry/crew-clothing'
import { crewHeadFit, expressions as e } from './geometry/crew-face'

// The gaze leads a turn. Brow, cheeks and lips answer at a slower tempo.
// The whole face stays attached to the same rotating head fitting.
const half = 0.5
type Head = ReturnType<typeof createCrewHead>
type Beat = { time: number, seed: number, lids: number, brow: number, interest: number, strain: number, talking: boolean }
function eyelids(head: Head, beat: Beat, yaw: number, nod: number, narrow: boolean) {
  const { time, seed, interest, strain } = beat
  const glance = Math.sin(time * e.glance.rate + seed)
  const dart = Math.tanh(glance * e.glance.rateOfTurn) * e.glance.shift
  const phase = (time + e.blink.offset + seed * e.blink.phase) % (e.blink.interval + seed * e.blink.change)
  const blink = Math.min(1, Math.abs(phase - e.blink.half) / e.blink.half)
  const closed = blink < e.blink.closed
  const listen = half + half * Math.cos(time * e.focus.rate + seed)
  const open = e.focus.rest + interest * e.focus.wake - e.focus.squint * strain + listen * e.focus.curiosity
  for (const [i, { pivot, fill, pupil }] of head.eyes.entries()) {
    if (fill.isEnabled() === closed) fill.setEnabled(!closed)
    pivot.scaling.y = Math.max(e.blink.closed, blink) * open * beat.lids * (narrow ? e.focus.narrow : 1)
    pupil.position.x = Math.min(e.glance.limit, Math.max(-e.glance.limit, dart * (1 - interest) + yaw * e.glance.follow))
    pupil.position.y = -nod * e.glance.tilt - strain * e.glance.strain
    const brow = head.brows[i]
    const lift = beat.brow * (i ? listen : 1 - listen) * e.focus.lift * (1 + interest) - strain * e.focus.knit
    brow.position.y = lift
    brow.position.z = -lift * e.focus.fall
  }
}

function speak(head: Head, beat: Beat) {
  const { time, talking, interest, strain, seed } = beat
  const accent = Math.sin(time * e.voice.pause + seed)
  const mouth = Math.sin(time * e.voice.beat + accent)
  const syllable = talking ? Math.max(0, accent + half) * Math.max(0, mouth) : 0
  for (const smile of [head.smile, head.grin]) {
    const relax = interest * e.voice.smile - strain * e.voice.hold
    smile.scaling.y = 1 + relax + syllable * e.voice.open
    smile.position.y = -e.voice.anchor * (smile.scaling.y - 1)
  }
  head.lip.setEnabled(syllable > e.voice.threshold)
  head.lip.scaling.y = e.lip.size[1] * Math.max(e.voice.threshold, syllable)
  return accent * (talking ? e.voice.nod : e.voice.listen * interest)
}

export function expression(head: Head, body: TransformNode, id: number, read: () => CrewAppearance | undefined) {
  const beat = { air: 0, landing: 0, time: 0, seed: id, lids: 1, brow: 1, interest: 0, strain: 0, talking: false }
  let lookDown = 0, lookSide = 0, headRoll = 0, breathPitch = 0, idleYaw = 0
  function look(pitch: number, yaw: number, roll: number, blend: number) {
    lookDown += (pitch - lookDown) * blend
    lookSide += (yaw - lookSide) * blend
    headRoll += (roll - headRoll) * blend
    head.pivot.rotation.set(lookDown + breathPitch, lookSide + idleYaw, headRoll)
  }
  function blink(time: number) {
    beat.time = time
    const breath = Math.sin(time * e.breath.speed + beat.seed * e.breath.phase)
    body.position.y = rise + e.breath.travel * breath
    head.pivot.position.y = crewHeadFit.position[1] + e.breath.travel * breath
    breathPitch = e.breath.nod * breath + speak(head, beat)
    idleYaw = e.breath.yaw * Math.sin(time * e.breath.look + id) * (1 - beat.interest)
    head.pivot.rotation.set(lookDown + breathPitch, lookSide + idleYaw, headRoll)
    eyelids(head, beat, lookSide, lookDown + breathPitch, read()?.eyes === 'narrow')
  }
  return { beat, look, blink }
}
