import { farmSounds as s } from '../assets/audio/farmyard.ts'
import type { FarmEvent } from '../farmstead.ts'
import { fullTurnRadians as turn } from '../math/angles.ts'
import type { ServerMessage } from '../protocol.ts'
import { groundHeight } from '../terrain.ts'
import { distance } from '../world.ts'
import { farmyard as site } from '../worlds/starter/layout/sites.ts'
import { addMode, band, finish, lowpass, mixInto, recipeRate, samples, shape, strike, whiteNoise } from './dsp.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import { variantRandom } from './recipe-kit.ts'
import type { Rendered } from './recipes.ts'

const anchors = {
  cow: site.pens[0],
  goat: site.pens[1],
  hen: site.pens[2],
  repair: site.bench,
  pump: site.pump,
  clear: site.table,
  chop: site.kitchen,
  stir: site.kitchen,
  deliver: site.stall,
  bottle: site.bench,
  sweep: site.compost,
}

function call(event: keyof typeof s.voices, pitch: number, random: () => number) {
  const voice = s.voices[event]
  const [offset, span] = voice.pulses[voice.pulses.length - 1]
  const out = samples(offset + span)
  const b = s.breath
  const air = band(whiteNoise(out.length, random), b.low, b.high)
  for (const [start, duration, level] of voice.pulses) {
    const first = Math.round(start * recipeRate)
    const length = Math.min(out.length - first, Math.round(duration * recipeRate))
    const base = voice.hz * (pitch + b.drift * (random() - random()))
    let phase = 0
    for (let i = 0; i < length; i++) {
      const t = i / length
      const vowel = Math.sin(Math.PI * Math.pow(t, voice.slope))
      const tremor = Math.sin(turn * voice.shimmer * i / recipeRate + vowel)
      const breath = air[first + i]
      const hz = base * (1 + tremor * voice.tremor + breath * b.jitter) + voice.bend * vowel - voice.fall * t
      phase += turn * hz / recipeRate
      let tone = breath * voice.air
      for (const [j, amplitude] of voice.levels.entries()) {
        const clarity = 1 + j * (1 - vowel) * b.close
        tone += amplitude * Math.sin((j + 1) * phase) / clarity
      }
      const edge = Math.min(1, t / b.attack, (1 - t) / b.decay)
      out[first + i] = tone * edge * level * (vowel + b.rasp) * (1 + b.flutter * tremor * voice.air)
    }
  }
  if (event === 'cow') {
    // Muffled beginning and tail as the mouth opens then closes.
    const { closed, open, onset, span: width, bloom } = s.lowing
    return finish(lowpass(out, (seconds) => {
      const t = Math.max(0, Math.min(1, (seconds / span - onset) / width))
      return closed + open * Math.pow(Math.sin(Math.PI * t), bloom)
    }))
  }
  return finish(out)
}

function clucks(pitch: number, random: () => number) {
  const c = s.clucks
  const [offset, span] = c.pulses[c.pulses.length - 1]
  const out = samples(offset + span)
  const air = band(whiteNoise(out.length, random), ...c.air)
  for (const [start, duration, hz, level] of c.pulses) {
    const first = Math.round(start * recipeRate)
    const length = Math.min(out.length - first, Math.round(duration * recipeRate))
    const [tick, tail, gain] = c.tick
    addMode(out, tick * pitch, tail, gain * level, start)
    let phase = 0
    for (let i = 0; i < length; i++) {
      const t = i / length
      const breath = air[first + i]
      phase += turn * hz * pitch * (1 + c.sweep * Math.exp(-t / c.slide) + breath * c.flutter) / recipeRate
      let tone = breath * c.rasp
      for (const [j, amplitude] of c.levels.entries()) tone += amplitude * Math.sin((j + 1) * phase)
      const edge = Math.min(1, t / c.attack, (1 - t) / c.decay)
      out[first + i] += tone * level * edge * Math.exp(-t / c.decay)
    }
  }
  return finish(out)
}

// Each short, rising partial starts at its own time and pitch.
// The second stroke of the handle has a longer tail.
function pour(out: Float32Array, random: () => number) {
  const w = s.water
  for (const [onset, span, count, level] of w.streams) {
    for (let i = 0; i < count; i++) {
      const t = random()
      const start = Math.round((onset + span * t) * recipeRate)
      const size = Math.pow(random(), w.size)
      const hz = w.hz[0] + (w.hz[1] - w.hz[0]) * size
      const gain = level * (1 - w.scatter * random()) * (1 - t + w.tail)
      const decay = recipeRate * w.decay / (1 + size)
      const last = Math.min(out.length - start, Math.round(decay * w.fade))
      for (let j = 0; j < last; j++) {
        const angle = turn * hz * j * (1 + w.rise * j / last) / recipeRate
        out[start + j] += Math.sin(angle) * Math.exp(-j / decay) * gain
      }
    }
  }
}

export function renderFarm(event: FarmEvent, seed: number) {
  const random = variantRandom(event, seed, 0)
  const pitch = 1 + (random() - random()) * s.pitchSpread
  if (event === 'hen') return clucks(pitch, random)
  if (event === 'cow' || event === 'goat') return call(event, pitch, random)
  const recipe = s.work[event]
  const out = samples(recipe.duration)
  for (const [hz, decay, gain, start] of recipe.modes) addMode(out, hz * pitch, decay, gain, start)
  const [low, high] = recipe.band
  const air = band(whiteNoise(out.length, random), low, high)
  for (const [start, attack, decay, level] of recipe.hits) mixInto(out, shape(air.slice(), strike(attack, decay, start)), level)
  if (event === 'pump') pour(out, random)
  return finish(out)
}

export function farmCue(event: FarmEvent, take: number, metres: number): Rendered {
  const seed = take % s.variants
  return {
    key: 'farm-' + event + '-' + seed,
    job: { family: 'farm', traits: { event }, seed },
    rate: recipeRate,
    gain: s.causes[event].gain * Math.sqrt(Math.max(0, 1 - metres / s.reach)),
  }
}

type Cause = NonNullable<Extract<ServerMessage, { type: 'farm-news' }>['cause']>
export function hearFarm(engine: AudioEngine, ear: Point3 | undefined, { event, serial, at }: Cause) {
  if (!ear) return
  const point = at ?? anchors[event]
  const cue = farmCue(event, serial, distance(point, ear))
  if (!cue.gain) return
  engine.play(cue, { bus: 'effects', position: { ...point, y: groundHeight(point) + s.causes[event].height } })
}
