import { handSong as s } from '../assets/audio/goldfinch.ts'
import { goldfinch as g } from '../assets/geometry/goldfinch.ts'
import { cartPose, musicPhase, type MusicFrame } from '../goldfinch.ts'
import { fullTurnRadians as turn } from '../math/angles.ts'
import { groundHeight } from '../terrain.ts'
import { distance } from '../world.ts'
import { addMode, band, finish, recipeRate, samples, whiteNoise } from './dsp.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import { variantRandom } from './recipe-kit.ts'
import type { Rendered } from './recipes.ts'

const clack = s.reeds.length
const pipe = clack + 1
export const whistleCue = () => organCue(pipe)
export const whistleHeight = s.whistle.height
export const whistleRange = g.reply
export const whistleLevel = s.whistle.gain

function fieldWhistle() {
  const w = s.whistle
  const out = samples(s.tail)
  const air = band(whiteNoise(out.length, variantRandom('signal', w.seed, 0)), ...w.band)
  let phase = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / recipeRate
    const hold = 1 - Math.exp(-t / w.lift)
    const release = Math.max(0, t - w.cutoff)
    const wind = hold * Math.exp(-release / w.fall)
    const pitch = w.pitch * (1 - w.rise * (1 - hold) + w.drift * Math.sin(turn * t * w.wobble) - w.fall * release)
    phase += turn * pitch / recipeRate
    out[i] = wind * (Math.sin(phase) + w.overtone * Math.sin(phase + phase) + air[i] * w.air)
  }
  return finish(out)
}

export function renderCrank(key: number) {
  if (key === pipe) return fieldWhistle()
  const out = samples(s.tail)
  if (key >= clack) {
    for (const [pitch, decay, gain] of s.rattle) {
      addMode(out, pitch, decay, gain)
      addMode(out, pitch + key, decay, s.secondary, s.follow)
    }
    return finish(out)
  }
  let phase = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / recipeRate
    const lilt = Math.sin(t * turn * s.breath + key)
    const pressure = 1 - Math.exp(-t / s.lift)
    const env = pressure * Math.exp(-Math.max(0, t - s.cutoff) / s.release) * (1 + s.air * lilt)
    phase += turn * s.reeds[key] * (1 - s.slope * (1 - pressure) + s.tremor * lilt) / recipeRate
    for (const [ratio, weight] of s.voice) out[i] += weight * Math.sin(phase * ratio) * env
  }
  for (const hz of s.crank) {
    addMode(out, hz, s.spring, s.key)
    addMode(out, hz + key, s.spring, s.key, s.keyTail)
  }
  return finish(out)
}

export function organCue(key: number): Rendered {
  return { key: 'organ:' + key, job: { family: 'organ', traits: { key }, seed: 0 }, gain: 1, rate: recipeRate }
}

// The shared clock selects each strike. Enter mid-phrase silently, never
// replay skipped notes after a rest, and leave the direction camera-relative.
export function musicSpace(listener: Point3, frame?: MusicFrame) {
  if (!frame) return 1
  const { atMarket, bass, treble } = musicPhase(frame)
  if (Math.min(bass, treble) > g.call) return 1
  const away = distance(listener, atMarket ? g.market : g.hollow)
  return away >= (atMarket ? s.range : g.whisper) ? 1 : s.quiet
}

export function roadSong(engine: AudioEngine) {
  let lastTime = -Infinity, previousTooth = 0, lastLow = Infinity, lastHigh = Infinity
  return (listener: Point3, frame: MusicFrame) => {
    const { song, time } = frame
    const elapsed = time - lastTime
    const tooth = Math.floor(song.along / s.stride)
    const rolled = previousTooth !== tooth
    previousTooth = tooth
    lastTime = time
    const { atMarket, bass, treble, calling } = musicPhase(frame)
    const firstLow = bass < lastLow
    const firstHigh = treble < lastHigh
    lastLow = bass
    lastHigh = treble
    if (elapsed <= 0 || elapsed > s.pause) return
    const at = atMarket ? g.market : cartPose(song)
    const away = distance(listener, at)
    const range = atMarket ? s.range : bass < g.call ? g.reply : g.whisper
    if (away > range) return
    // Carry a little further through the pines. The source stays on the ray
    // from the listener to the pipes, including its vertical component.
    const attenuation = Math.min(1, (range - away) / s.falloff)
    const scale = Math.min(1, s.range / Math.max(1, away))
    function play(key: number, level: number) {
      const x = listener.x + scale * (at.x - listener.x)
      const z = listener.z + scale * (at.z - listener.z)
      const y = listener.y + scale * (groundHeight(at) + s.tall - listener.y)
      engine.play(organCue(key), { bus: 'ambience', position: { x, y, z }, gain: attenuation * level })
    }
    function phrase(notes: readonly (readonly [number, number])[], age: number, gain: number, fresh = false) {
      if (age > g.call) return
      for (const [start, key] of notes) {
        if (start <= age && (start > age - elapsed || (fresh && !start && age <= s.pause))) play(key, gain)
      }
    }
    if (frame.whistle !== undefined && frame.whistle <= time && frame.whistle > time - elapsed) play(pipe, whistleLevel)
    if (rolled && !atMarket && away < s.range) play(clack, s.clatter)
    if (song.free === undefined) {
      phrase(s.echo, bass, s.response)
      phrase(s.lost, calling, s.distant)
    }
    else {
      phrase(s.low, bass, s.lower, firstLow)
      phrase(s.high, treble, s.upper, firstHigh)
      if (!atMarket) phrase(s.high, bass, s.upper, firstLow)
      phrase(s.high, calling, s.square)
    }
  }
}
