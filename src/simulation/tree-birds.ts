import { woodland } from '../worlds/starter/layout/wildlife.ts'
import { smoothstep } from '../math/smoothstep.ts'
import type { Weather } from '../protocol.ts'
import { seededRandom } from '../seeded-random.ts'
import { groundHeight } from '../terrain.ts'
import { isNight } from '../weather.ts'
import { distance } from '../world.ts'
import { grip, type BirdTree, type FlightPoint } from '../woodland-sites.ts'
import { nearestVisitor, type Visitor } from './roe-trail.ts'

const { birds: b, bark } = woodland
export type TreeBird = 'jay' | 'woodpecker'
const half = 0.5

export function treeBird(trees: BirdTree[], species: TreeBird, seed: number) {
  const climber = species === 'woodpecker'
  const random = seededRandom(seed + Number(climber))
  let tree = climber ? trees[0] : trees[1]
  let state = 'watching', since = 0, until = climber ? b.hop : b.watch
  let climb = 0, departure = 0
  const seat = () => climber ? grip(tree, bark.base + climb) : { ...tree.perch, heading: tree.heading }
  let start: FlightPoint = seat()
  let phase = random() * b.change

  function change(activity: string, time: number, duration: number) {
    state = activity
    since = time
    until = time + duration
  }

  function fly(time: number, visitors: Visitor[], other: BirdTree) {
    const alternatives = trees.filter((t) => t !== tree && t !== other)
    if (!alternatives.length) return
    start = seat()
    const safety = (t: BirdTree) => Math.min(b.disturb, nearestVisitor(t.plant, visitors).gap)
    const safe = alternatives.filter((t) => safety(t) >= b.disturb)
    const options = safe.length ? safe : alternatives.sort((a, c) => safety(c) - safety(a)).slice(0, 1)
    tree = options[Math.floor(random() * options.length)]
    climb = 0
    const end = seat()
    departure = Math.atan2(end.x - start.x, end.z - start.z)
    phase = time + b.change * (1 + random())
    change('flying', time, Math.hypot(distance(start, end), end.y - start.y) / (climber ? b.flutter : b.glide))
  }
  function update(time: number, weather: Weather, walkers: Visitor[], other: BirdTree) {
    const dark = isNight(weather.hour)
    const danger = nearestVisitor(tree.plant, walkers).gap < b.alert
    const wet = weather.rain > b.rain
    if (state === 'flying' && time >= until) change('watching', time, b.watch)
    if (state !== 'flying') {
      if ((danger && time - since >= b.shift) || (!dark && !wet && time > phase)) fly(time, walkers, other)
      else if (dark || wet) {
        if (state !== 'sheltering') change('sheltering', time, b.watch)
      }
      else if (time >= until) {
        if (climber && state === 'climbing') {
          climb += b.jump
          change('probing', time, b.drum)
        }
        else if (state === 'probing' || state === 'calling') change('watching', time, b.pause * (half + random()))
        else if (climber && climb + b.jump > bark.climb) fly(time, walkers, other)
        else change(climber ? 'climbing' : 'calling', time, climber ? b.ascent : b.song)
      }
    }
    let at = seat()
    if (state === 'flying') {
      const t = (time - since) / (until - since)
      const mix = (a: number, c: number) => a + (c - a) * t
      const x = mix(start.x, at.x), z = mix(start.z, at.z)
      const y = Math.max(groundHeight({ x, z }) + b.approach, mix(start.y, at.y) + Math.sin(Math.PI * t) * b.swoop)
      at = { x, y, z, heading: departure }
    }
    if (state === 'climbing') at = grip(tree, bark.base + climb + b.jump * smoothstep((time - since) / (until - since)))
    return { x: at.x, y: at.y, z: at.z, heading: at.heading, species, activity: state, speed: state === 'flying' ? b.glide : 0 }
  }
  return { update, tree: () => tree }
}
