import { standingPlants } from '../highwood-standing.ts'
import { nearGradedRoad, roadClearance, onRoadsChange } from '../roads.ts'
import { highwoodGroundAt, habitatFromGround, dominantHabitat } from '../worlds/starter/highwood-habitat.ts'
import { seededRandom } from '../seeded-random.ts'
import { groundHeight } from '../terrain.ts'
import { listeningSites, type ListeningPlace } from '../woodland-sites.ts'
import { distance, offset, type Point } from '../world.ts'
import { onHighwood } from '../worlds/starter/highwood-habitat-source.ts'
import { browseRun as b, pearClose, woodland } from '../worlds/starter/layout/wildlife.ts'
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
      const next = path[1]
      // A trunk behind the bed can make the longest escape double back
      // along the incoming path. Prefer a shorter, open side exit instead.
      if (!next || (next.x - at.x) * (at.x - from.x) + (next.z - at.z) * (at.z - from.z) < 0) continue
      if (path.length > best.length) best = path
      if (best.length > b.refugeLegs) break
    }
    return best.slice(1)
  }
  return { trace, refuge, extend }
}

// Revisit the two trails in the walking guide first. Their old survey
// seeds still need a standing tree, safe ground and both ways out.
function* beds(sites: ListeningPlace[]) {
  for (const [id, bed] of [['pear-close', pearClose.bed], ['alder-bank', b.fordBed]] as const) {
    const centre = standingPlants().find((p) => p.layer === 'canopy' && distance(p, bed) < b.sample)
    if (centre) yield { centre, id, seed: bed.seed }
  }
  for (const { centre, roll, key } of canopySurvey(sites)) {
    yield { centre, id: 'wild-run-' + key, seed: Math.floor(roll * woodland.ground.seed) }
  }
}

export function browseRuns() {
  if (cached) return cached
  const sites = listeningSites()
  const runs: Run[] = []
  for (const { centre, id, seed } of beds(sites)) {
    if (!onHighwood(centre) || sites.some((p) => distance(p, centre) < b.spacing) || runs.some((p) => distance(p, centre) < b.spacing)) continue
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
    // Where a trunk closes the gap, leave the first checked leg unworn
    // as a way out and start the bed one bend farther into the wood.
    if (!before.length && stop > b.minimum) before.push(...run.splice(0, 1))
    if (!before.length || !after.length) continue
    runs.push({ ...run[0], run, before, after, id, seed, deer: species === 'roe-deer', species })
  }
  for (const site of runs) continueRun(site, runs)
  cached = runs
  return runs
}

const pair = 2
const stride = b.sample * b.steps
export function besideRun(p: Point, site: Run, radius: number) {
  const { run } = site
  if (distance(p, site) > (run.length - 1) * stride + radius) return false
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1], dx = run[i].x - a.x, dz = run[i].z - a.z
    const u = p.x - a.x, v = p.z - a.z
    const t = Math.max(0, Math.min(1, (u * dx + v * dz) / (stride * stride)))
    if ((u - t * dx) ** pair + (v - t * dz) ** pair < radius * radius) return true
  }
  return false
}

// A second pass preserves existing beds and species. Only link different
// patches, with space to leave the last clearing if someone gives chase.
function continueRun(site: Run, sites: Run[]) {
  const random = seededRandom(site.seed + b.reachLegs)
  if (random() >= b.through || (site.species && !site.deer)) return
  const { run } = site
  const at = run[run.length - 1], prev = run[run.length - pair]
  const { extend, refuge } = survey(random)
  const path = extend(at, Math.atan2(at.x - prev.x, at.z - prev.z), b.reachLegs)
  const habitat = dominantHabitat(habitatFromGround(highwoodGroundAt(at)))
  let best = -Infinity, end = 0
  for (let i = 1; i < path.length; i++) {
    const p = path[i]
    if (sites.some((r) => r !== site && besideRun(p, r, b.buffer))) break
    if (i > b.steps && besideRun(p, site, b.buffer)) break
    if (i < b.crossing) continue
    const ground = highwoodGroundAt(p)
    if (dominantHabitat(habitatFromGround(ground)) === habitat) continue
    const score = ground.gapPatch + ground.wetness * half - ground.rock - ground.slope + i / b.reachLegs
    if (score > best) {
      end = i
      best = score
    }
  }
  if (!end) return
  const after = refuge(path[end], path[end - 1])
  if (!after.length) return
  run.push(...path.slice(1, end + 1))
  site.after = after
}
