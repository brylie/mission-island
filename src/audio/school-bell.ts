import { schoolBellSound as s } from '../assets/audio/school-bell.ts'
import type { Snapshot } from '../protocol.ts'
import { bellRange, strikeAt } from '../school-bell.ts'
import { belfry } from '../school-paving.ts'
import { seededRandom } from '../seeded-random.ts'
import { roomAt } from '../walk-in-rooms.ts'
import { motionTime } from '../weather.ts'
import { addMode, band, finish, mixInto, recipeRate, samples, whiteNoise } from './dsp.ts'
import type { AudioEngine, Lane, Point3 } from './engine.ts'
import type { Rendered } from './recipes.ts'

export function renderSchoolBell() {
  const out = samples(s.seconds)
  for (const [i, loud] of s.strikes.entries()) {
    const at = strikeAt(i)
    for (const [ratio, decay, level] of s.partials) addMode(out, s.note * ratio, decay, level * loud, at)
  }
  // Iron on bronze: a short bright tick at every strike.
  const tick = band(whiteNoise(out.length, seededRandom(s.tick.seed)), ...s.tick.band)
  for (let i = 0; i < tick.length; i++) {
    let level = 0
    for (const [k, loud] of s.strikes.entries()) {
      const t = i / recipeRate - strikeAt(k)
      if (t >= 0) level += loud * Math.exp(-t / s.tick.decay)
    }
    tick[i] *= level
  }
  mixInto(out, tick, s.tick.level)
  return finish(out, recipeRate, s.fade)
}

export const schoolBellCue: Rendered = { key: 'school-bell', job: { family: 'school-bell', traits: {}, seed: 0 }, gain: 1, rate: recipeRate }

// How the bell reaches one pair of ears. Far away it is later and fainter, which
// is the whole lesson on the blackboard.
export function bellArrival(listener: Point3) {
  const range = bellRange(listener)
  if (range >= s.reach) return
  // Keep the bearing and roll the level off here, so it carries over the village.
  const near = Math.min(1, s.horizon / Math.max(1, range))
  const along = (from: number, to: number) => from + near * (to - from)
  return {
    delay: range / s.speed,
    gain: Math.max(s.carry, s.gain * (1 - range / s.reach) ** (1 + 1)) * Math.min(1, (s.reach - range) / s.edge) * (roomAt(listener) ? s.indoors : 1),
    position: { x: along(listener.x, belfry.x), y: along(listener.y, belfry.y), z: along(listener.z, belfry.z) },
  }
}

// The longest a ring can still be on its way to somebody in reach, or dying away beside them.
const longest = s.seconds + s.reach / s.speed

export function hearSchoolBell(engine: AudioEngine) {
  let heard: number | undefined
  let lane: Lane | null | undefined
  return (listener: Point3, state: Snapshot) => {
    const rung = state.schoolBell
    const age = rung === undefined ? longest : motionTime(state) - rung
    if (age < 0 || age >= longest) {
      lane?.dispose()
      lane = undefined
      return
    }
    const arrival = bellArrival(listener)
    lane ??= engine.lane('ambience', true)
    if (!lane) return
    // Somebody walking during the ring keeps the belfry on its true side.
    if (arrival) lane.setPosition(arrival.position)
    lane.setGain(arrival?.gain ?? 0)
    if (!arrival || rung === heard) return
    if (engine.play(schoolBellCue, { bus: 'ambience', lane, at: engine.now() + arrival.delay - age, join: true })) heard = rung
  }
}
