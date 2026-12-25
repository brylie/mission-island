import type { createCrew } from './crew'
import { balance as b } from './geometry/crew-balance.ts'

type Crew = ReturnType<typeof createCrew>
type Aim = { arm: number, side: number, elbow: number }
const hands = 2

// Drive the torso and reaching arm from one phrase. Let any task
// take over the whole gesture, including the fingers and the shoulder. An odd-job load in the right hand leaves
// the wave to the left.
export function greeting(crew: Crew, pose: { z: number, y: number }, free: boolean, reach: number, stoop: number, raised: boolean, { talking, oddLoad }: { talking?: boolean, oddLoad?: unknown }) {
  const waveHand = oddLoad ? 0 : 1
  crew.beat.canWave = free && !reach && !stoop
  const waving = crew.beat.canWave && raised
  const { time, seed } = crew.beat
  const w = b.wave, talk = b.chat
  const beat = time * w.beat + seed
  const side = waveHand ? 1 : -1
  const speaker = seed % hands ? -1 : 1
  const phrase = crew.beat.canWave && !waving && talking ? Math.max(0, Math.cos(time * talk.pause + seed) + talk.space) / (1 + talk.space) : 0
  pose.z += waving ? side * w.lean : speaker * talk.lean * phrase
  pose.y -= waving ? side * w.twist : speaker * talk.twist * phrase
  return { waving, waveHand, beat, speaker, phrase }
}

function converse(crew: Crew, target: Aim, amount: number) {
  const { seed } = crew.beat
  const talk = b.chat
  const emphasis = seed === talk.artist
  const pitch = emphasis ? talk.open : talk.arm + talk.vary * Math.sin(seed)
  return {
    arm: target.arm + amount * pitch,
    side: target.side + amount * talk.side,
    elbow: target.elbow + amount * (emphasis ? talk.show : talk.elbow),
  }
}

function wave(phase: number) {
  const w = b.wave
  return { arm: w.arm + w.arc * Math.cos(phase), side: w.side, elbow: w.elbow + w.sweep * Math.sin(phase) }
}

export function gestureArm(crew: Crew, i: number, motion: ReturnType<typeof greeting>, target: Aim, grip: number, blend: number) {
  const { waving, waveHand, beat, speaker, phrase } = motion
  const w = b.wave, talk = b.chat
  if (waving && i === waveHand) {
    const sway = Math.sin(beat - w.lag)
    crew.arms[i].position.y += w.lift
    crew.fingers[i].curl(0, blend, w.fan + w.flutter * sway, 0, w.turn, w.cup * sway)
    return wave(beat)
  }
  const give = (i ? 1 : -1) === speaker ? phrase : 0
  crew.arms[i].position.y += give * talk.lift
  crew.fingers[i].curl(grip * (1 - give), blend, talk.fan * give, 0, talk.turn * give, talk.bend * give)
  return give ? converse(crew, target, give) : target
}
