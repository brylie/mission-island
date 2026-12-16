import { birdTraces, cacheVisit } from './bird-traces.ts'
import { coastalCanopy } from '../green-planting.ts'
import { standingPlants } from '../highwood-standing.ts'
import type { Weather } from '../protocol.ts'
import { onRoadsChange } from '../roads.ts'
import { seededRandom } from '../seeded-random.ts'
import { treeSeat, type BirdTree, type ListeningPlace } from '../woodland-sites.ts'
import { buildings, distance, type Point } from '../world.ts'
import type { Planting } from '../worlds/starter/highwood-planting.ts'
import { woodland } from '../worlds/starter/layout/wildlife.ts'
import type { Visitor } from './roe-trail.ts'
import { treeBird } from './tree-birds.ts'

const radius = 19
const spacing = 41
const approach = 9
const half = 0.5
const minimum = 3
const choices = 4
const climbShare = 0.35
const wake = radius + woodland.view.bird + approach
const { minSpacing, seed } = woodland.ground
function crossesRoof(houses: typeof buildings, plants: Planting[], tree: Planting) {
  if (!houses.length) return false
  const points = [...plants, tree]
  const xs = points.map((a) => a.x), zs = points.map((a) => a.z)
  return houses.some((h) => h.x + h.w * half + minSpacing > Math.min(...xs) && h.x - h.w * half - minSpacing < Math.max(...xs)
    && h.z + h.d * half + minSpacing > Math.min(...zs) && h.z - h.d * half - minSpacing < Math.max(...zs))
}

const key = (x: number, z: number) => x + ':' + z

// Survey the canopy that actually grew, including the first island and
// the margins beyond the listening patches. Buckets only index neighbours.
export function canopyRuns(sites: ListeningPlace[]) {
  const random = seededRandom(seed)
  const bins = new Map<string, Planting[]>()
  const trees = [...coastalCanopy(), ...standingPlants()].filter((p) => p.layer === 'canopy' && p.age !== 'young')
  const candidates = trees.map((p) => {
    const x = Math.floor(p.x / radius), z = Math.floor(p.z / radius)
    const bin = bins.get(key(x, z)) ?? []
    bin.push(p)
    bins.set(key(x, z), bin)
    return { p, x, z, rank: random(), roll: random() }
  })
  const runs: { centre: Point, plants: Planting[], roll: number }[] = []
  for (const { p, x, z, roll } of candidates.sort((a, b) => a.rank - b.rank)) {
    if (sites.some((s) => distance(p, s) < spacing) || runs.some((r) => distance(p, r.centre) < spacing)) continue
    const nearby = buildings.filter((h) => Math.abs(h.x - p.x) < h.w * half + radius + minSpacing && Math.abs(h.z - p.z) < h.d * half + radius + minSpacing)
    const plants: Planting[] = [p]
    for (let i = x - 1; i <= x + 1; i++) for (let j = z - 1; j <= z + 1; j++) {
      for (const tree of bins.get(key(i, j)) ?? []) {
        if (distance(p, tree) > radius || plants.some((a) => distance(a, tree) < minSpacing)) continue
        if (crossesRoof(nearby, plants, tree)) continue
        plants.push(tree)
      }
    }
    if (plants.length >= minimum) runs.push({ centre: p, plants, roll })
  }
  return runs
}

let survey: ReturnType<typeof canopyRuns> | undefined
onRoadsChange(() => {
  survey = undefined
})

export const canopySurvey = (sites: ListeningPlace[]) => survey ??= canopyRuns(sites)

export function canopyFlight(sites: ListeningPlace[], memory = birdTraces()) {
  const runs = canopySurvey(sites).map(({ centre, plants, roll }, index) => {
    let bird: ReturnType<typeof treeBird> | undefined
    let time = 0, cursor = 0
    const seats: BirdTree[] = []
    const id = 'canopy-' + index
    function prepare() {
      const seat = treeSeat(plants[cursor++], centre)
      if (seat) seats.push(seat)
      if (seats.length >= minimum && (seats.length >= choices || cursor === plants.length)) {
        const key = Math.floor(roll * seed)
        bird = roll < climbShare ? treeBird(seats, 'woodpecker', key) : treeBird(seats, 'jay', key, cacheVisit(memory, id, key))
      }
    }
    function step(dt: number, visitors: Visitor[], weather: Weather, observing: boolean) {
      if (!bird) return
      time += dt
      const pose = bird.update(time, weather, observing ? [] : visitors, bird.tree())
      if (visitors.some((p) => distance(p, pose) < woodland.view.bird + approach)) return { ...pose, id }
    }
    return { centre, prepare, step, pending: () => !bird && cursor < plants.length }
  })

  // Resolve only one branch mesh per host update, nearest first. Keep
  // its small contact strip and discard the mesh before the next tick.
  return (dt: number, visitors: Visitor[], weather: Weather, observing: boolean) => {
    const poses = []
    let nearest = wake, prepare: (() => void) | undefined
    for (const run of runs) {
      let gap = Infinity
      for (const p of visitors) gap = Math.min(gap, distance(p, run.centre))
      if (gap >= wake) continue
      if (gap < nearest && run.pending()) {
        nearest = gap
        prepare = run.prepare
      }
      const pose = run.step(dt, visitors, weather, observing)
      if (pose) poses.push(pose)
    }
    prepare?.()
    return poses
  }
}
