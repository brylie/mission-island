import { windfall, windfallHeading } from './windfall.ts'
import { browsePatches } from './nibbles.ts'
import { seededRandom } from '../seeded-random.ts'
import { groundHeight } from '../terrain.ts'
import { isNight } from '../weather.ts'
import { distance, type Point } from '../world.ts'
import { browseRun as b, woodland } from '../worlds/starter/layout/wildlife.ts'
import { nearestVisitor, type Hoofprint, type Visitor } from './roe-trail.ts'
import type { Run } from './browse-runs.ts'
import type { Weather } from '../protocol.ts'

const leg = b.sample * b.steps
const { roe: r } = woodland
const endpoints = 2
const half = 0.5
const moving = { 'roe-deer': 'walking', 'red-fox': 'patrolling', 'mountain-hare': 'wandering' }
function still(kind: keyof typeof moving, gap: number, hide: boolean) {
  if (gap < r.feel) return kind === 'red-fox' ? 'watching' : 'alert'
  if (hide) return kind === 'mountain-hare' ? 'sheltering' : 'resting'
  return kind === 'red-fox' ? 'watching' : 'grazing'
}

// Travel in metres along the checked centreline. Pauses and changes of
// direction belong to the animal, independent of the renderer's tiles.
export function runVisitor({ run, before, after, id, seed, species }: Run) {
  if (!species) return
  const kind = species
  const random = seededRandom(seed)
  const length = leg * (run.length - 1)
  const path = [...before, ...run, ...after]
  const lower = -before.length * leg, upper = length + after.length * leg
  const browse = species === 'roe-deer' ? browsePatches() : undefined
  const sniff = species === 'red-fox' ? windfall(seed) : undefined
  const prints: Hoofprint[] = []
  function point(metres: number) {
    const index = (Math.min(upper, Math.max(lower, metres)) - lower) / leg
    const i = Math.min(path.length - endpoints, Math.floor(index))
    const a = path[i], next = path[i + 1], t = index - i
    return { x: a.x + (next.x - a.x) * t, z: a.z + (next.z - a.z) * t }
  }
  let s = random() * length, direction = s < length * half ? 1 : -1
  let pause = random() * r.graze, escape = 0, time = 0
  let nextStop = random() * length
  let last: Point | undefined
  let heading: number | undefined
  function aim(visitor: Visitor) {
    const ahead = point(s + leg), behind = point(s - leg)
    direction = distance(ahead, visitor) > distance(behind, visitor) ? 1 : -1
    escape = r.minEscape
    pause = 0
  }
  function destination(hide: boolean) {
    if (escape > 0) return direction > 0 ? upper : lower
    if (s > length || hide) direction = -1
    if (s < 0) direction = 1
    if (hide || s < 0) return 0
    return direction > 0 ? length : 0
  }
  let verge: number | undefined
  function pose(at: Point, action: string, dt: number) {
    const a = point(s - half), z = point(s + half)
    const ahead = Math.atan2(direction * (z.x - a.x), direction * (z.z - a.z))
    if (action !== 'grazing') verge = undefined
    else if (browse && verge === undefined) {
      verge = browse.verge({ ...at, heading: ahead })
      if (verge === undefined) pause = 0
    }
    const target = action === 'foraging' ? windfallHeading(at) : verge ?? ahead
    heading ??= ahead
    const diff = target - heading
    const limit = dt * b.turn
    heading += Math.max(-limit, Math.min(limit, Math.atan2(Math.sin(diff), Math.cos(diff))))
    let activity = action
    if (action === 'grazing' && browse) {
      if (verge === undefined || Math.cos(target - heading) < b.aligned) activity = 'alert'
      else if (browse.bite({ ...at, heading }, dt)) pause = 0
    }
    return { heading, activity }
  }
  function settle(hide: boolean, here: Point) {
    if (hide) {
      pause = r.look
      return
    }
    direction *= -1
    pause = r.graze * (1 + random())
    nextStop = random() * length
    for (let i = 0; i < b.foraging.tries && browse?.spent(point(nextStop)); i++) nextStop = random() * length
    if (browse?.spent(here) && s > 0) pause = r.look
    escape = 0
  }
  function travel(dt: number, end: number) {
    const speed = escape > 0 ? r.bound : b.pace[kind]
    const previous = s
    s += Math.sign(end - s) * Math.min(Math.abs(end - s), speed * dt)
    if (escape > 0) return { speed, activity: 'fleeing' }
    if ((s - nextStop) * (previous - nextStop) < 0 && !browse?.spent(point(s))) {
      pause = r.look + random() * r.graze
      if (random() < b.turnBack) direction *= -1
    }
    return { speed, activity: moving[kind] }
  }
  function motion(dt: number, here: Point, gap: number, shelter: boolean, end: number, weatherNow: Weather) {
    if (sniff?.(dt, here, gap, weatherNow, shelter || escape > 0)) return { speed: 0, activity: 'foraging' }
    return pause > 0
      ? { speed: 0, activity: still(kind, gap, s === 0 || shelter) }
      : travel(dt, end)
  }
  return (dt: number, visitors: Visitor[], weather: Weather, islandTime = time + dt) => {
    time += dt
    browse?.grow(islandTime)
    const here = point(s)
    const { gap, visitor } = nearestVisitor(here, visitors)
    const shelter = weather.rain > r.heavy || (kind === 'roe-deer' && isNight(weather.hour))
    const danger = visitor && gap < r.bolt
    escape -= dt
    pause -= dt
    if (danger) aim(visitor)
    const end = destination(shelter)
    const stopped = s === end
    if (stopped) settle(Boolean(danger || shelter), here)
    const { speed, activity: action } = motion(dt, here, gap, shelter, end, weather)
    const at = point(s)
    const { heading, activity } = pose(at, action, dt)
    if (kind === 'roe-deer' && speed && (!last || distance(at, last) >= r.hoofGap)) {
      prints.push({ ...at, heading: Math.atan2(at.x - here.x, at.z - here.z), time })
      last = at
    }
    while (prints.length && (prints.length > r.trackLimit || time - prints[0].time > r.trackSeconds)) prints.shift()
    return {
      animal: { ...at, id: id + '/' + kind, species: kind, y: groundHeight(at), activity, speed, heading },
      bites: browse?.frame(),
      tracks: prints.map((p) => ({ ...p, time: time - p.time })),
    }
  }
}
