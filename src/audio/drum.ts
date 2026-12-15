import { coveVoice as k, capstan as a } from '../assets/audio/cove.ts'
import { windfish as w } from '../assets/geometry/windfish.ts'
import { waterLevel } from '../terrain.ts'
import { distance, skiffStart, type Point } from '../world.ts'
import { bridles, flying, type Windfish } from '../windfish.ts'
import { addMode, addThump, band, finish, mixInto, recipeRate, samples, shape, strike, whiteNoise } from './dsp.ts'
import { clamp01, jitter, variantRandom } from './recipe-kit.ts'
import type { AudioEngine, Point3 } from './engine.ts'

export type DrumVoice = 'blue' | 'ochre' | 'vane' | 'canvas'

export function renderDrum(kind: DrumVoice, seed: number) {
  const out = samples(a.life)
  const random = variantRandom(kind, seed, 0)
  const cloth = kind === 'canvas'
  const scale = jitter(random, a.vary) * a.pitch[kind]
  const air = whiteNoise(out.length, random)
  const modes = cloth ? a.spar : kind === 'vane' ? a.bell : a.clink
  const strikes = cloth ? a.flip : kind === 'vane' ? a.fly : a.pawl
  addThump(out, ...a.swing)
  for (const [time, strength] of strikes) {
    const start = time * jitter(random, a.gap)
    for (const [freq, ring, gain] of modes) {
      addMode(out, freq * scale, ring, strength * gain * jitter(random, a.push), start)
    }
    const [rise, decay, level] = cloth ? a.weave : a.scrape
    const swipe = strike(rise, decay, start)
    mixInto(out, shape(band(air, a.low, a.high * scale), swipe), level * strength)
  }
  return finish(out)
}

function drumLevel(kind: DrumVoice, gap: number, ear: Point3) {
  const falloff = gap / a.reach
  if (kind !== 'vane') return 1 - falloff
  if (ear.y < waterLevel) return (1 - falloff) * a.muted
  return (1 - falloff * falloff) * a.presence
}

// The sound belongs to a physical tooth, not an input button. Fast
// catch-up can skip one. Never replay a row of clicks on first sight.
export function hearDrum(engine: AudioEngine) {
  let last: number[] | undefined
  let next = 0, listenUntil = 0
  return (ear: Point3, story?: Windfish, time = 0, canvas = false, boat: Point = skiffStart, minutes?: number) => {
    if (engine.state() !== 'running') {
      last = undefined
      return 0
    }
    if (!story && !canvas) {
      if (last?.every((tick) => tick === 0)) return 0
      last = a.kinds.map(() => 0)
      return 0
    }
    const now = bridles.map((i) => Math.floor((story?.ends[i].paid ?? 0) * w.haul.latches))
    const rising = flying(story, time, minutes)
    now.push(Number(rising >= a.breach), Number(canvas))
    // Let the swell fall back while the spindle climbs. Waiting until
    // the bell itself leaves the first stroke under the previous wave.
    if (rising > 0 && rising < a.breach && distance(ear, w.site) < a.cameraReach) {
      listenUntil = engine.now() + a.advance
    }
    if (last) {
      for (const [i, kind] of a.kinds.entries()) {
        if (now[i] <= last[i]) continue
        const onboard = kind === 'canvas'
        const position = { ...(onboard ? boat : w.site), y: waterLevel + a.elevation[i] }
        const gap = Math.hypot(distance(ear, position), ear.y - position.y)
        if (gap > a.reach || (onboard && engine.now() < next)) continue
        const seed = now[i] % k.seeds
        const job = { family: 'cove' as const, traits: { kind }, seed }
        const gain = a.volume[i] * drumLevel(kind, gap, ear)
        if ((onboard || kind === 'vane') && gap < a.booth) listenUntil = engine.now() + a.tail
        engine.play({ key: 'drum/' + kind + '/' + seed, job, gain, rate: recipeRate }, { position })
        if (onboard) next = engine.now() + a.life
      }
    }
    last = now
    return a.lee * clamp01(listenUntil - engine.now())
  }
}
