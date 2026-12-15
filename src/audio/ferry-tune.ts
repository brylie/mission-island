import { kestrelSound } from '../assets/audio/bay-bells.ts'
import { harbourVoice } from './bay-bells.ts'
import { calendarRate } from '../weather.ts'
import { ferryTune as tune } from '../assets/audio/ferry-tune.ts'
import { gathering } from '../assets/geometry/green-life.ts'
import { loft as shed, loftLook } from '../assets/geometry/boat-loft.ts'
import { groundHeight } from '../terrain.ts'
import { cleats } from '../boat-loft.ts'
import { rooms } from '../garden-sites.ts'
import type { Snapshot } from '../protocol.ts'
import { addMode, finish, recipeRate, samples } from './dsp.ts'
import type { createAudioEngine } from './engine.ts'
import type { Rendered } from './recipes.ts'

const bell = 2
const replies = 5
const floor = groundHeight(shed)
const lineHeight = floor + shed.line.h
const responders = [...rooms.map(({ piano }) => piano), gathering.bell, ...cleats.map((at) => ({ ...at, h: lineHeight })), { x: shed.x, z: shed.z + loftLook.wall.eaves, h: floor + loftLook.wall.lampsY }]

export function renderFerryTune(index: number) {
  if (index >= kestrelSound.first) return harbourVoice(index)
  const out = samples(tune.seconds)
  for (const [at, hz] of tune.phrases[index]) {
    for (const [ratio, decay, gain] of index >= bell ? tune.brass : tune.piano) {
      addMode(out, hz * ratio, decay, gain, at)
    }
  }
  return finish(out)
}

export function ferryCue(index: number): Rendered {
  return { key: 'tune:' + index, job: { family: 'tune', traits: { index }, seed: 0 }, gain: 1, rate: recipeRate }
}

export function createFerryMusic(engine: ReturnType<typeof createAudioEngine>) {
  const heard = new Map<number, number>()
  return (state: Snapshot) => {
    responders.forEach(({ x, z, h }, index) => {
      const loft = index === replies ? state.rig?.chime : state.rig?.lines[index - bell - 1]?.strike
      const then = index > bell ? loft : index === bell ? state.bellAt : state.music?.[index]
      if (then === undefined || then === heard.get(index) || state.islandTime - then > tune.maxAge * calendarRate(state.dayMinutes)) return
      heard.set(index, then)
      engine.play(ferryCue(index), { bus: 'ambience', position: { x, z, y: h }, gain: tune.gain })
    })
  }
}
