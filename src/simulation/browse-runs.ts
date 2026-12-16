import { nearGradedRoad, roadClearance, onRoadsChange } from '../roads.ts'
import { highwoodGroundAt } from '../worlds/starter/highwood-habitat.ts'
import { seededRandom } from '../seeded-random.ts'
import { groundHeight } from '../terrain.ts'
import { listeningSites, type ListeningPlace } from '../woodland-sites.ts'
import { distance, offset, type Point } from '../world.ts'
import { onHighwood } from '../worlds/starter/highwood-habitat-source.ts'
import { browseRun as b, woodland } from '../worlds/starter/layout/wildlife.ts'
import { canopySurvey } from './canopy-flight.ts'
import { canOccupyGround } from './movement.ts'

const tau = Math.PI + Math.PI
const half = 0.5
export type Run = ListeningPlace & { run: Point[], before: Point[], after: Point[], species?: 'red-fox' | 'mountain-hare' | 'roe-deer' }
let cached: Run[] | undefined
onRoadsChange(() => {
  cached = undefined
})

// Pick a gap beside a trunk, then explore short, grade-limited legs.
// Reject a blocked leg as a whole. Never cut a corner through a tree.
function survey(random: () => number) {
  function clear(p: Point) {
    return (!nearGradedRoad(p) || roadClearance(p) > b.treeGap) && canOccupyGround(p, b.reach, woodland.roe.shore)
  }
  function extend(start: Point, bearing: number, legs: number) {
    let heading = bearing
    const path = [start]
    for (let leg = 0; leg < legs; leg++) {
      const turn = (random() - half) * half
      const from = path[path.length - 1]
      const angle = b.bends.find((bend) => {
        const pose = { ...from, heading: heading + turn + bend }
        let y = groundHeight(from)
        for (let j = 1; j <= b.steps; j++) {
          const p = offset(pose, 0, j * b.sample)
          const next = groundHeight(p)
          if (Math.abs(next - y) > b.grade * b.sample || !clear(p)) return false
          y = next
        }
        const end = offset(pose, 0, b.steps * b.sample)
        return distance(start, end) > distance(start, from) + b.sample
      })
      if (angle === undefined) break
      heading += turn + angle
      path.push(offset({ ...from, heading }, 0, b.steps * b.sample))
    }
    return path
  }
  function trace(home: Point) {
    for (let trial = 0; trial < b.attempts; trial++) {
      const heading = random() * tau
      const start = offset({ ...home, heading }, 0, b.treeGap + b.sample)
      if (!clear(start)) continue
      const path = extend(start, heading, b.legs)
      if (path.length > b.minimum) return path
    }
  }
  function refuge(at: Point, from: Point) {
    const bearing = Math.atan2(at.x - from.x, at.z - from.z)
    let best = [at]
    for (const turn of woodland.roe.angles) {
      const path = extend(at, bearing + turn, b.refugeLegs)
      if (path.length > best.length) best = path
      if (best.length > b.refugeLegs) break
    }
    return best.slice(1)
  }
  return { trace, refuge }
}

export function browseRuns() {
  if (cached) return cached
  const sites = listeningSites()
  const runs: Run[] = []
  for (const [i, { centre, roll }] of canopySurvey(sites).entries()) {
    if (!onHighwood(centre) || sites.some((p) => distance(p, centre) < b.spacing) || runs.some((p) => distance(p, centre) < b.spacing)) continue
    const seed = Math.floor(roll * woodland.ground.seed) + i
    const random = seededRandom(seed)
    const { trace, refuge } = survey(random)
    const run = trace(centre)
    if (!run) continue
    // Stop at the best feeding opening in the outer part of the walk.
    let best = -Infinity, stop = b.minimum
    for (let j = b.minimum; j < run.length; j++) {
      const ground = highwoodGroundAt(run[j])
      const appeal = ground.gapPatch + ground.wetness * half - ground.rock - ground.slope
      if (appeal > best) {
        best = appeal
        stop = j
      }
    }
    run.length = stop + 1
    const resident = random()
    let species: Run['species']
    if (resident < b.fox) species = 'red-fox'
    else if (resident < b.hare) species = 'mountain-hare'
    else if (resident < b.presence) species = 'roe-deer'
    const before = refuge(run[0], run[1]).reverse()
    const after = refuge(run[stop], run[stop - 1])
    if (!before.length || !after.length) continue
    runs.push({ ...run[0], run, before, after, id: 'wild-run-' + i, seed, deer: species === 'roe-deer', species })
  }
  cached = runs
  return runs
}
