import { lanternWater as pond } from '../assets/geometry/lantern-site.ts'
import { penny } from '../assets/geometry/penny-post.ts'
import type { Mailboat, PennyPost } from '../penny-post.ts'
import { distance, type Point } from '../world.ts'
import type { Point3 } from './engine.ts'
import type { CountrySound } from './countryside-recipes.ts'

const radius = 18
const firstWake = 0.39
const launchGain = 0.67
const openingGain = 0.62
const toolGain = 0.69
const variations = 4
type Emit = (name: CountrySound, at: Point3, seed: number, gain?: number, effect?: boolean) => void

// Observe edges rather than playing a catch-up flourish when someone
// arrives. Store coordinates by value. Workbench mutates its boat on seek.
export function passageSounds(emit: Emit) {
  let previous: { x: number, z: number, elapsed: number, moored: boolean } | undefined
  let initialized = false
  let repaired = false, runs = 0
  return (listener: Point3, story?: PennyPost, boat?: Mailboat) => {
    const count = story?.runs ?? 0
    const mend = story?.repair?.kind
    function cue(name: CountrySound, position: Point, gain: number) {
      if (distance(position, listener) < radius) emit(name, { x: position.x, z: position.z, y: pond.level + penny.lift }, count % variations, gain, true)
    }
    if (initialized) {
      if (mend && !repaired) cue(mend === 'wood' ? 'mallet' : 'canvas', mend === 'wood' ? penny.cradle : penny.loom, toolGain)
      if (boat && !previous?.elapsed && boat.elapsed > 0 && boat.elapsed < firstWake) cue('launch', boat, launchGain)
      if (boat?.moored && previous && !previous.moored && boat.elapsed - previous.elapsed < firstWake) cue('mallet', boat, openingGain)
      if (previous && count > runs) cue('paper', previous, openingGain)
    }
    initialized = true
    previous = boat ? { x: boat.x, z: boat.z, elapsed: boat.elapsed, moored: boat.moored } : undefined
    runs = count
    repaired = Boolean(mend)
  }
}
