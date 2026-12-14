import { birdLife, birdRecipe } from '../assets/audio/birds.ts'
import type { Snapshot } from '../protocol.ts'
import { groundHeight } from '../terrain.ts'
import { motionTime } from '../weather.ts'
import { distance } from '../world.ts'
import { alderMarsh } from '../worlds/starter/layout/wildlife.ts'
import { birdCue } from './bird-recipes.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import { variantRandom } from './recipe-kit.ts'

const n = birdRecipe.night
const quiet = new Set(['fleeing', 'alert', 'hiding'])

// Choose the same small conversation at both seats. Perceived level
// and direction come from each listener's own position and camera.
export function afterDark(engine: AudioEngine) {
  let last: number | undefined
  return (listener: Point3, state: Pick<Snapshot, 'islandTime' | 'dayMinutes' | 'forest' | 'frogs' | 'weather'>) => {
    const time = motionTime(state)
    const previous = last
    last = time
    const { hour, rain } = state.weather
    if (previous === undefined || time <= previous || time - previous > n.shift || (hour < n.start && hour > n.dawn)) return
    const crosses = (when: number) => previous < when && time >= when
    const turn = Math.floor(time / n.banks)
    const random = variantRandom('cove', turn, 0)
    const start = turn * n.banks + n.shift + random() * n.answer
    const first = turn % alderMarsh.quietBanks.length
    const reply = start + n.answer + n.chirrup * random()
    for (const [slot, when] of [start, reply].entries()) {
      if (!crosses(when)) continue
      const side = (first + slot) % alderMarsh.quietBanks.length
      const frog = state.frogs?.[alderMarsh.refuges.length + side]
      if (!frog || quiet.has(frog.state)) continue
      if (distance(listener, frog) > n.span || variantRandom('cove', turn, slot + 1)() > n.chance) continue
      const position = { ...frog, y: groundHeight(frog) + n.high }
      engine.play(birdCue({ call: 'croak' }, (side + turn) % birdLife.variants), { bus: 'ambience', position, gain: n.voice })
    }
    const bar = Math.floor(time / n.owlSeconds)
    const wait = n.owlSeconds * (n.delay + variantRandom('owl', bar, 0)() * n.spread)
    if (!crosses(bar * n.owlSeconds + n.shift + wait) || rain > n.wind) return
    for (const bird of state.forest?.animals ?? []) {
      if (bird.species !== 'tawny-owl' || bird.speed > n.hush || bird.activity === 'alert' || bird.activity === 'feeding') continue
      if (distance(listener, bird) > n.away) continue
      engine.play(birdCue({ call: 'owl' }, bar % birdLife.variants), { bus: 'ambience', position: bird, gain: n.call })
    }
  }
}
