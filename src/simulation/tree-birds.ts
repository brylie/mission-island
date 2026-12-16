import type { cacheVisit } from './bird-traces.ts'
import { sounding } from '../bird-phrase.ts'
import { woodland } from '../worlds/starter/layout/wildlife.ts'
import { smoothstep } from '../math/smoothstep.ts'
import type { Weather } from '../protocol.ts'
import { seededRandom } from '../seeded-random.ts'
import { throughTrees } from './bough-flight.ts'
import { isNight } from '../weather.ts'
import { grip, type BirdTree } from '../woodland-sites.ts'
import { nearestVisitor, type Visitor } from './roe-trail.ts'

const { birds: b, bark } = woodland
export type TreeBird = 'jay' | 'woodpecker'
const half = 0.5
const climbingStream = 769

export function treeBird(trees: BirdTree[], species: TreeBird, seed: number, cache?: ReturnType<typeof cacheVisit>) {
  const climber = species === 'woodpecker'
  const random = seededRandom(seed + (climber ? climbingStream : 0))
  let tree = climber ? trees[0] : trees[1]
  let state = 'watching', since = 0, until = climber ? b.hop : b.watch
  let climb = 0
  const seat = () => climber ? grip(tree, bark.base + climb) : { ...tree.perch, heading: tree.heading }
  let trip: ReturnType<typeof throughTrees>
  let phase = (half + random()) * b.change

  function change(activity: string, time: number, duration: number) {
    state = activity
    since = time
    until = time + duration
  }

  function fly(time: number, visitors: Visitor[], other: BirdTree) {
    const alternatives = trees.filter((t) => t !== tree && t !== other)
    if (!alternatives.length) return
    const start = seat()
    const safety = (t: BirdTree) => Math.min(b.disturb, nearestVisitor(t.plant, visitors).gap)
    const safe = alternatives.filter((t) => safety(t) >= b.disturb)
    const options = safe.length ? safe : alternatives.sort((a, c) => safety(c) - safety(a)).slice(0, 1)
    tree = options[Math.floor(random() * options.length)]
    climb = 0
    const end = seat()
    trip = throughTrees(start, end, climber, trees)
    phase = time + b.change * (1 + random())
    change('flying', time, trip.duration)
  }
  function ordinary(time: number, weather: Weather, walkers: Visitor[], other: BirdTree) {
    const dark = isNight(weather.hour)
    const danger = nearestVisitor(tree.plant, walkers).gap < b.alert
    const wet = weather.rain > b.rain
    if (state === 'flying' && time >= until) change('watching', time, b.watch)
    // Land the short hop before sheltering or taking off from the new hold.
    if (state === 'climbing') {
      if (time < until) return snapshot(time - since)
      climb += b.jump
      change('probing', time, b.drum)
    }
    // A listener already has the whole phrase. Keep the bill at its
    // source through the last contact, then respond to the disturbance.
    else if (sounding(state, time - since)) return snapshot(time - since)
    if (state !== 'flying') {
      if ((danger && time - since >= b.shift) || (!dark && !wet && time > phase)) fly(time, walkers, other)
      else if (dark || wet) {
        if (state !== 'sheltering') change('sheltering', time, b.watch)
      }
      else if (time >= until) {
        if (state === 'probing' || state === 'calling') change('watching', time, b.pause * (half + random()))
        else if (climber && climb + b.jump > bark.climb) fly(time, walkers, other)
        else change(climber ? 'climbing' : 'calling', time, climber ? b.ascent : b.song)
      }
    }
    return snapshot(time - since)
  }

  function snapshot(age: number) {
    const activity = state
    if (state === 'flying') return { ...trip.sample(age), species, activity }
    const at = state === 'climbing' ? grip(tree, bark.base + climb + b.jump * smoothstep(age / (until - since))) : seat()
    const lean = 'lean' in at ? at.lean : undefined
    const phrase = state === 'probing' || state === 'calling' ? age : undefined
    return { x: at.x, y: at.y, z: at.z, heading: at.heading, lean, phrase, species, activity, speed: 0 }
  }
  function update(time: number, weather: Weather, walkers: Visitor[], other: BirdTree) {
    const visit = cache?.(time, tree, state === 'watching', weather, walkers)
    return visit ? { ...visit, species } : ordinary(time, weather, walkers, other)
  }
  return { update, tree: () => tree }
}
