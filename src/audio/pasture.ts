import { croftSong as s } from '../assets/audio/croft.ts'
import { meadow } from '../assets/geometry/pasture.ts'
import { fullTurnRadians as turn } from '../math/angles.ts'
import type { Pasture } from '../simulation/pasture.ts'
import { distance, type Point } from '../world.ts'
import { addMode, band, finish, recipeRate, samples, whiteNoise } from './dsp.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import { variantRandom } from './recipe-kit.ts'
import type { Rendered } from './recipes.ts'

const metal = s.voices.length
const last = metal - 1
export const pastureCue = (i: number, seed: number): Rendered => ({
  key: 'pasture-' + i + '-' + seed,
  job: { family: 'pasture', traits: { i }, seed },
  gain: 1,
  rate: recipeRate,
})

function bell(i: number) {
  const b = s.ring
  const out = samples(b.duration)
  const hz = s.brass[i]
  for (const [ratio, decay, gain] of b.modes) {
    addMode(out, hz * ratio, decay, gain)
    addMode(out, hz * ratio, decay, gain * b.hush, b.echo)
  }
  addMode(out, hz * b.rattle, b.tap, b.hush)
  return finish(out)
}

// The breath and harmonic comb follow a bent, unstable fundamental. Vary
// pulse depth as the mouth opens and let the high partials close first.
export function renderPasture(i: number, seed: number) {
  if (i >= metal) return bell(i - metal)
  const r = s.voices[i]
  const harmonics = i === last ? s.upper : s.lower
  const random = variantRandom('sheep', i, seed)
  const floor = r.floor * (1 + s.drift * (random() - random()))
  const vibrato = turn * (r.flutter + random())
  const out = samples(r.duration)
  const gust = band(whiteNoise(out.length, random), s.rasp, s.soft)
  let phase = 0
  for (let k = 0; k < out.length; k++) {
    const t = k / recipeRate, life = t / r.duration
    const lift = Math.min(1, life / s.lift)
    const fall = Math.min(1, (1 - life) / s.slope)
    const arc = Math.sin(Math.PI * Math.pow(life, s.nose))
    const rasp = Math.sin(t * vibrato + Math.sin(life * turn))
    const hz = floor + r.arc * arc + floor * (s.swing * rasp + s.grain * gust[k])
    phase += hz * turn / recipeRate
    let voice = 0
    for (const [n, level] of harmonics.entries()) {
      const softness = 1 + (1 - arc) * n * s.flutter
      voice += Math.sin((n + 1) * phase) * level / softness
    }
    const edge = Math.sin(phase * s.nose) * s.split + gust[k] * (s.breath + s.grain * rasp)
    const weight = lift * fall * (1 - s.flutter * rasp) * (s.nose + arc * s.slope)
    out[k] = weight * (voice + edge)
  }
  return finish(out)
}

export function hearPasture(engine: AudioEngine) {
  let lastTime = -Infinity
  let heard = -Infinity
  let priorStamp: number | undefined, priorPost: number | undefined
  return (listener: Point3, time: number, field?: Pasture, rang?: number) => {
    const previous = lastTime
    lastTime = time
    // A pull can be stamped with the last island tick already seen on
    // this machine. A peer rendering every packet must still hear it.
    const changed = rang !== priorStamp || field?.lastBell !== priorPost
    priorStamp = rang
    priorPost = field?.lastBell
    if (!changed && time === previous) return
    if (!field || rang === undefined || field.lastBell === undefined || time < previous || time - previous > s.pause) {
      heard = -Infinity
      return
    }
    const post = meadow.calls[field.lastBell]
    function play(at: Point, y: number, voice: number, gain: number) {
      const fade = 1 - distance(listener, at) / s.distance
      if (fade <= 0) return
      engine.play(pastureCue(voice, voice >= metal ? 0 : field?.lastBell ?? 0), { bus: 'ambience', position: { x: at.x, y, z: at.z }, gain: gain * Math.sqrt(fade) })
    }
    if (changed && rang <= time && time - rang < s.pause) {
      heard = rang
      play(post, 1, metal + field.lastBell, s.level)
    }
    if (heard !== rang || field.side === undefined) return
    function answer(i: number, at: number, p: Pasture) {
      if (previous < at && time >= at) play(p.sheep[i], s.heights[i], i, s.voices[i].level)
    }
    answer(0, rang + s.reply, field)
    answer(last, rang + s.answer, field)
  }
}
