import { seededRandom } from '../seeded-random.ts'
import { groundHeight, waterLevel, withinSkiffBoundary } from '../terrain.ts'
import { distance, offset, type Point } from '../world.ts'
import { streamReaches } from '../worlds/starter/highwood-streams.ts'
import { shoalSurvey as s } from '../worlds/starter/layout/wildlife.ts'

const waterDepth = (point: Point) => Math.max(0, waterLevel - groundHeight(point))
const turn = Math.PI + Math.PI
const half = 0.5
export interface FishingGround extends Point {
  depth: number
  shelf: number
  shelter: number
  score: number
  heading: number
}

export function accessibleShelf(site: FishingGround) {
  return withinSkiffBoundary(site) && site.depth >= s.minimum
}

export function weighShelf(point: Point): FishingGround {
  const depth = waterDepth(point)
  let shelf = 0, shelter = 0, gradient = 0, heading = 0
  for (let i = 0; i < s.probes; i++) {
    const bearing = i * turn / s.probes
    const d = waterDepth(offset({ ...point, heading: bearing }, 0, s.probeRadius))
    if (d >= s.edge) shelf++
    if (d < s.minimum) shelter++
    if (d - depth > gradient) {
      heading = bearing + Math.PI * half
      gradient = d - depth
    }
  }
  shelf /= s.probes
  shelter /= s.probes
  const suitable = depth >= s.minimum && depth < s.maximum && shelf >= s.minimumClear
  const exposure = Math.min(1, gradient / s.probeRadius)
  const deep = Math.abs(depth - s.feeding) / s.maximum
  const merit = shelf + shelter * s.shelterBonus - exposure * s.slopeWeight - deep * s.depthWeight
  const score = suitable ? Math.max(0, Math.min(1, merit)) : 0
  return { x: point.x, z: point.z, depth, shelf, shelter, score, heading }
}

function bestShelf(mouth: Point, angle: number) {
  let best: FishingGround | undefined
  for (const gap of s.distances) {
    for (let i = 0; i < s.directions; i++) {
      const probe = offset({ ...mouth, heading: angle + i * turn / s.directions }, 0, gap)
      const depth = waterDepth(probe)
      if (depth < s.minimum || depth >= s.maximum) continue
      const sample = weighShelf(probe)
      if (sample.score > (best?.score ?? 0) && accessibleShelf(sample)) best = sample
    }
  }
  return best
}

// Sample only the thirty terminal reaches. Independent roll and priority
// give each candidate a stable draw as the density changes.
export function feedingGrounds(seed: number = s.seed, density: number = s.density) {
  const rand = seededRandom(seed)
  const choices = []
  for (const reach of streamReaches) {
    if (reach.down >= 0) continue
    const mouth = reach.points[reach.points.length - 1]
    const score = bestShelf(mouth, turn * rand())
    const roll = rand(), priority = rand()
    if (score && roll < density * score.score) choices.push({ site: score, priority })
  }
  const sites: FishingGround[] = []
  for (const { site } of choices.sort((a, b) => b.priority - a.priority)) {
    if (sites.every((p) => distance(p, site) >= s.spacing)) sites.push(site)
    if (sites.length >= s.capacity) break
  }
  return sites
}

// Choose a wet route along the shelf, preferring the contour to a
// plunge into deeper water. This is a soft destination, not a lane.
// Individuals can leave it on a fright, steer around land and rejoin.
export function feedingRun(site: FishingGround) {
  let bearing = site.heading
  let best = -Infinity
  let length = 0
  for (let i = 0; i < s.directions; i++) {
    const heading = site.heading + i * turn / s.directions
    let merit = 0
    for (let gap = s.bankProbe; gap <= s.returnGap; gap += s.bankProbe) {
      const probe = offset({ ...site, heading }, 0, gap)
      const depth = waterDepth(probe)
      if (depth < s.minimum || !withinSkiffBoundary(probe)) break
      merit += 1 - Math.min(1, Math.abs(depth - s.feeding) / s.maximum)
      if (merit <= best) continue
      best = merit
      bearing = heading
      length = gap
    }
  }
  const span = Math.max(s.ramp, length)
  return (time: number) => {
    const gap = length * half * (1 - Math.cos(time * s.travel / span / half))
    return { x: gap * Math.sin(bearing), z: gap * Math.cos(bearing) }
  }
}
