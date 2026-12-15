import { shelfSounds as s } from '../assets/audio/garden.ts'
import { fullTurnRadians as turn } from '../math/angles.ts'
import { seededRandom } from '../seeded-random.ts'
import { addMode, addThump, band, finish, mixInto, recipeRate, samples, shape, strike, whiteNoise } from './dsp.ts'

export type YardVoice = 'brush' | 'wood' | 'cups' | 'linen' | 'settle'

export function renderFurniture(kind: YardVoice, seed: number) {
  const out = samples(s.length)
  const { knock, grain, modes } = s[kind]
  const [low, high, attack, decay, gain] = grain
  const speed = s.variants[seed % s.variants.length]
  const brush = band(whiteNoise(out.length, seededRandom(seed + s.seed)), low, high)
  const [from, to, fall, body] = knock
  addThump(out, from, to, fall, body)
  mixInto(out, shape(brush, strike(attack, decay)), gain)
  for (const [hz, tail, level, start] of modes) addMode(out, hz * speed, tail, level, start / speed)
  if (kind === 'brush') {
    const random = seededRandom(seed + s.seed)
    const drag = s.drag
    for (let i = 0; i < drag.flecks; i++) {
      const t = (i + random()) * drag.span / drag.flecks
      const duration = drag.fall + random() * drag.width
      mixInto(out, shape(brush, strike(drag.scrape * random(), duration, t)), drag.crack + random() * drag.step)
    }
  }
  if (kind === 'settle') {
    const j = s.joint
    const weight = strike(j.lift, j.release, j.start)
    let phase = 0
    for (let i = 0; i < out.length; i++) {
      const t = i / recipeRate
      phase += turn * speed * j.pitch * (1 - j.dip * Math.sin(j.slow * t)) / recipeRate
      out[i] += j.rasp * weight(t) * Math.sin(phase + j.grit * Math.sin(j.fast * t))
    }
  }
  return finish(out)
}
