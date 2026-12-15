import { woodland } from '../worlds/starter/layout/wildlife.ts'
import { cellCentre, type HabitatGrid } from '../habitat/habitat-grid.ts'
import type { Weather } from '../protocol.ts'
import { seededRandom } from '../seeded-random.ts'
import { groundHeight } from '../terrain.ts'
import { isNight } from '../weather.ts'
import { distance, offset, type Point } from '../world.ts'
import type { ListeningPlace } from '../woodland-sites.ts'
import { canOccupyGround } from './movement.ts'

const { roe: r, ground: g } = woodland
const half = 0.5
export interface Visitor extends Point { noise: number }
export interface Hoofprint extends Point { heading: number, time: number }

const clear = (point: Point) => canOccupyGround(point, r.radius, r.shore)
const towards = (from: Point, to: Point) => Math.atan2(to.x - from.x, to.z - from.z)
const arc = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta))

// Noise matters more than distance. A running partner can raise the alarm
// while the quiet spotter watches from much closer.
export function nearestVisitor(at: Point, walkers: readonly Visitor[]) {
  let gap = Infinity, visitor: Visitor | undefined
  for (const walker of walkers) {
    const d = distance(at, walker) - walker.noise
    if (d < gap) {
      gap = d
      visitor = walker
    }
  }
  return { gap, visitor }
}

export function roeTrail(site: ListeningPlace, grid: HabitatGrid) {
  const rand = seededRandom(site.seed)
  const browse = grid.cells.flatMap((cell, index) => {
    const point = cellCentre(grid, index)
    if (!cell.land || !cell.cover || distance(site, point) > r.return || !clear(point)) return []
    const forage = cell.weights.edge + cell.weights.birch + cell.weights.bracken * half
    return [{ ...point, cover: cell.canopy, forage, last: -Infinity }]
  })
  if (!browse.length) return
  const tracks: Hoofprint[] = []
  const initial = clear(site) ? site : browse[0]
  let at: Point = { x: initial.x, z: initial.z }, heading = rand() * Math.PI
  let activity = 'grazing', until = r.graze, speed = 0, wary = 0
  let goal: typeof browse[number] | undefined
  let spooked = false

  function choose(time: number, hide: boolean) {
    let best = -Infinity
    for (const patch of browse) {
      const travel = distance(at, patch)
      if (travel < g.entryRange) continue
      const fresh = Math.min(1, (time - patch.last) / r.trackSeconds)
      const appeal = hide ? patch.cover : patch.forage + fresh - distance(site, patch) / r.return
      const score = appeal + rand() * half - travel / r.return
      if (score > best) {
        best = score
        goal = patch
      }
    }
  }
  function advance(direction: number, dt: number, fleeing: boolean, time: number) {
    const span = (fleeing ? r.bound : r.walk) * dt
    const turn = fleeing ? Math.PI : r.turn * dt
    const facing = heading + Math.max(-turn, Math.min(turn, arc(direction - heading)))
    for (const angle of r.angles) {
      const pose = { ...at, heading: facing + angle }
      const next = offset(pose, 0, span)
      if (Math.abs(groundHeight(next) - groundHeight(at)) > span * r.maxGrade || !clear(next)) continue
      if (span > r.stride && !clear(offset(pose, 0, span * half))) continue
      at = next
      heading = pose.heading
      speed = span / dt
      activity = fleeing ? 'fleeing' : 'walking'
      if (!tracks.length || distance(at, tracks[tracks.length - 1]) >= r.hoofGap) tracks.push({ ...at, heading, time })
      return
    }
    goal = undefined
    activity = 'watching'
    until = time + r.look
  }

  function browseOrRest(time: number, dt: number, hide: boolean) {
    if (time >= until && !goal) choose(time, hide)
    if (goal && distance(at, goal) > r.radius && time < until + r.return) {
      advance(towards(at, goal), dt, false, time)
    }
    else if (goal || time >= until || (activity === 'grazing' && hide)) {
      if (goal && !hide) goal.last = time
      goal = undefined
      activity = hide ? 'resting' : rand() < r.quiet ? 'grazing' : 'watching'
      until = time + (hide ? r.rest : activity === 'grazing' ? r.graze : r.look) * (1 + rand())
    }
  }

  return (time: number, dt: number, visitors: Visitor[], weather: Weather, alarm: boolean) => {
    const { gap, visitor } = nearestVisitor(at, visitors)
    const hide = isNight(weather.hour) || weather.rain > r.heavy
    const caught = gap < r.bolt
    speed = 0
    while (tracks.length && (tracks.length > r.trackLimit || time - tracks[0].time > r.trackSeconds)) tracks.shift()
    if (caught) {
      spooked = true
      until = time + r.minEscape
      goal = undefined
    }
    if (spooked && time < until && visitor) {
      advance(towards(visitor, at), dt, true, time)
      wary = 0
    }
    else if (spooked || ((gap < r.feel || alarm) && wary < r.habituate)) {
      spooked = false
      wary += dt
      if (visitor) heading += Math.max(-r.look * dt, Math.min(r.look * dt, arc(towards(at, visitor) - heading)))
      activity = 'alert'
      until = time + r.caution
      goal = undefined
    }
    else {
      if (gap > r.feel && !alarm) wary = 0
      browseOrRest(time, dt, hide)
    }
    return { deer: { ...at, heading, y: groundHeight(at), activity, speed }, tracks: tracks.slice(-r.trackLimit) }
  }
}
