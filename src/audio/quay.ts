import { ferryLandingModel } from '../assets/geometry/ferry-terminal-model.ts'
import { moor } from '../assets/geometry/quay.ts'
import { quaySounds as s } from '../assets/audio/quay.ts'
import type { BayState } from '../bay-bells.ts'
import { cratesPerStage } from '../ferry-repair.ts'
import { fullTurnRadians as turn } from '../math/angles.ts'
import { seededRandom } from '../seeded-random.ts'
import { motionTime } from '../weather.ts'
import { distance, ferryTerminal } from '../world.ts'
import { rampDeck, yardDrop } from '../worlds/starter/ferry-terminal.ts'
import { addMode, addThump, band, finish, mixInto, recipeRate, samples, shape, strike, whiteNoise } from './dsp.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import type { Rendered } from './recipes.ts'

const w = s.wave
const pair = 2
const half = 0.5
const stroke = (k: number) => k * w.interval + w.swing * Math.sin(k * w.race)

function fender(out: Float32Array, random: () => number, speed: number) {
  function wash([low, high, rise, decay]: readonly number[], start: number) {
    const sound = band(whiteNoise(out.length, random), low * speed, high * speed)
    mixInto(out, shape(sound, strike(rise, decay, start)), w.rush)
  }
  wash(w.wash, 0)
  wash(w.run, s.delay * speed)
  for (const [hz, decay, gain, start] of w.gurgle) addMode(out, hz * speed, decay, gain, start * speed)
  for (const [hz, decay, gain, start] of w.clunk) addMode(out, hz * speed, decay, gain, start / speed)
  const pull = strike(...w.pull)
  const release = strike(...w.slip)
  const fibre = band(whiteNoise(out.length, random), w.rubHz, w.rubHz * w.harmonic)
  let phase = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / recipeRate
    phase += turn * w.hz * speed * (1 + w.lilt * Math.sin(w.bow * t)) / recipeRate
    const grain = Math.sin(t * turn * w.grit * speed)
    const drag = pull(t * speed) + w.reply * release(t * speed)
    const squeak = Math.sin(phase * w.harmonic + w.rub * grain)
    const tension = Math.sin(phase) + w.rub * squeak + w.fibre * Math.sin(phase * w.harmonic * w.harmonic)
    out[i] += drag * (1 + w.lilt * grain) * (tension * w.body + w.rub * fibre[i])
  }
}

export function quayVoice(index: number) {
  const out = samples(s.time)
  const random = seededRandom(s.seed + index)
  if (index >= s.feet) fender(out, random, w.variants[(index - s.feet) % w.variants.length])
  else {
    addThump(out, ...s.knock)
    const [low, high, rise, decay] = s.grains
    const flick = shape(band(whiteNoise(out.length, random), low, high), strike(rise, decay))
    mixInto(out, flick)
    for (const [hz, decay, gain, start] of s.samples[index - s.first]) addMode(out, hz, decay, gain, start)
  }
  return finish(out)
}

// Both listeners hear the same side of the ramp. No queue of missed
// sounds when a crew drives into range or jumps over the night.
export function quayPlayer(engine: AudioEngine, cue: (index: number) => Rendered, bell: number) {
  let count = -1
  let restored = false
  let last = -Infinity
  return (listener: Point3, state: BayState) => {
    const now = motionTime(state)
    const past = last, before = count, wasOpen = restored
    const repair = state.ferryRepair
    const entry = repair?.ledger[repair.stage]
    const crate = entry?.crates.reduce((a, b) => a + b, 0) ?? 0
    count = repair ? repair.stage * cratesPerStage + crate : -1
    restored = repair?.restoredAt !== undefined
    last = now
    if (before < 0 || !repair || now < past || now - past > s.tick || distance(listener, ferryTerminal) > s.hearing) return
    const emit = (index: number, at: Point3, gain: number, delay = 0) =>
      engine.play(cue(index), { bus: 'ambience', position: at, gain, at: engine.now() + delay })
    if (count > before) {
      const current = repair.ledger[Math.floor((count - 1) / cratesPerStage)]
      const material = current?.fitted?.[(count - 1) % cratesPerStage]?.material
      emit(material === 'stone' ? s.first + 1 : s.first, { ...yardDrop, y: s.position }, s.slip)
    }
    if (!restored) return
    if (!wasOpen) {
      emit(s.wire, { ...ferryTerminal, y: s.position }, s.release)
      s.song.forEach((note, i) => void emit(bell + note, { x: ferryTerminal.x, z: rampDeck.near, y: s.position }, s.lift, s.delay + i * s.beat))
    }
    const cycle = Math.floor(now / w.interval)
    for (const k of [cycle, cycle + 1]) {
      const at = stroke(k)
      if (past >= at || now < at) continue
      const side = Math.sign(Math.sin(k * w.scatter)) || 1
      const x = ferryTerminal.x + side * (ferryTerminal.width * half + moor.tire.hang)
      const { posts } = ferryLandingModel.deck
      const rows = Math.ceil((rampDeck.near - posts.endInset - rampDeck.far) / posts.spacing)
      const z = rampDeck.near - posts.endInset - (rows - 1 - k % moor.wetRows) * posts.spacing
      emit(s.feet + k % w.variants.length, { x, y: moor.tire.lift, z }, k % pair ? s.low : s.high)
    }
  }
}
