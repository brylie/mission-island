import { waterAt } from '../lantern-water.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { nearGradedRoad, roadClearance } from '../roads.ts'
import { seededRandom } from '../seeded-random.ts'
import { coastBounds, groundHeight } from '../terrain.ts'
import { daySeconds, isNight } from '../weather.ts'
import { distance, offset, type Point } from '../world.ts'
import type { BirdTree } from '../woodland-sites.ts'
import type { Weather } from '../protocol.ts'
import { canOccupyGround } from './movement.ts'
import { nearestVisitor, type Visitor } from './roe-trail.ts'

const radius = 0.42
const roadMargin = 1.1
const maxRise = 0.13
const half = 0.5
const reach = 18
const startGrowth = 0.43
const seedling = 0.24
const full = 2.4
const fade = 2.8
const visits = 38
const fedDelay = 5
const steps = 3
const odds = 0.52
const wait = 9
const recall = 0.16
const safe = 5
const wet = 0.5
const journey = 1.35
const digging = 2.6
const step = 0.55
const foot = 0.009
const bill = 0.14
const arc = 0.24
const stream = 4611

export interface BirdTrace extends Point {
  id: string
  kind: 'pellets' | 'cache'
  size: number
  growth: number
}

function clear(p: Point) {
  if (nearGradedRoad(p) && roadClearance(p) < roadMargin) return false
  if (!canOccupyGround(p, radius, waterAt(p) + radius)) return false
  const y = groundHeight(p)
  return [radius, -radius].every((d) => Math.abs(groundHeight({ ...p, x: p.x + d }) - y) < maxRise && Math.abs(groundHeight({ ...p, z: p.z + d }) - y) < maxRise)
}

const limit = 96
const maxId = 48
export interface SeedCache extends Point { id: string, since: number }

// Old survey numbers and new metre coordinates both keep their ground
// positions on load. A retired patch's seed can still become a pine.
function usable(row: SeedCache, now: number, bounds: ReturnType<typeof coastBounds>) {
  if (!row || typeof row.id !== 'string' || row.id.length > maxId || !/^(?:canopy-(?:\d+|-?\d+--?\d+)|(?:alder|westfell|wild--?\d+--?\d+)\/jay)$/.test(row.id)) return false
  const { west, east, north, south } = bounds
  return Number.isFinite(row.since) && row.since >= 0 && row.since <= now
    && Number.isFinite(row.x) && Number.isFinite(row.z) && row.x > west && row.x < east && row.z > south && row.z < north && clear(row)
}

export function birdTraces(saved?: SeedCache[], seconds = 0) {
  const signs = new Map<string, { at: Point, kind: BirdTrace['kind'], since: number }>()
  let now = seconds
  function save() {
    const caches: SeedCache[] = []
    for (const [id, { at, kind, since }] of signs) if (kind === 'cache') caches.push({ id, x: at.x, z: at.z, since })
    return caches.length ? { seedCaches: caches } : {}
  }
  if (Array.isArray(saved)) {
    const bounds = coastBounds()
    for (const row of saved.slice(0, limit)) {
      if (usable(row, now, bounds)) signs.set(row.id, { at: { x: row.x, z: row.z }, kind: 'cache', since: row.since })
    }
  }
  function nearby(people: Point[]) {
    const traces: BirdTrace[] = []
    for (const [id, { at, kind, since }] of signs) {
      const days = (now - since) / daySeconds
      const size = kind === 'pellets' ? 1 - smoothstep((days - full) / (fade - full)) : 1
      if (!size || !people.some((p) => distance(p, at) < reach)) continue
      const age = days - startGrowth
      const growth = kind === 'pellets' ? 0 : seedling * smoothstep(age / seedling) + (1 - seedling) * smoothstep(age / (full - startGrowth))
      traces.push({ id, x: at.x, z: at.z, kind, size, growth })
    }
    return traces
  }
  return {
    nearby,
    save,
    now: () => now,
    tick: (seconds: number) => { now = seconds },
    signs,
  }
}
export type BirdTraces = ReturnType<typeof birdTraces>

// Only count time actually sitting at this roost. Sleeping patches accrue
// neither hunting nor attendance, but the signs already there still age.
export function owlWatch(memory: BirdTraces, name: string) {
  const owls = new Map<number, { fed: boolean, seat?: BirdTree, attended: number }>()
  return (key: number, tree: BirdTree, fed: boolean, perched: boolean, dt: number) => {
    const owl = owls.get(key) ?? { fed: false, attended: 0 }
    owls.set(key, owl)
    owl.fed ||= fed
    if (!perched) return
    if (owl.seat !== tree) {
      owl.attended = 0
      owl.seat = tree
    }
    owl.attended += dt
    const linger = visits * (1 + half * Math.sin(tree.plant.x))
    if (owl.attended < (owl.fed ? fedDelay : linger)) return
    owl.attended = 0
    const id = name + '/roost/' + tree.plant.x + '/' + tree.plant.z
    const old = memory.signs.get(id)
    if (old && memory.now() - old.since < daySeconds) return
    const { x, z } = tree.perch
    if (!clear({ x, z })) return
    memory.signs.set(id, { at: { x, z }, kind: 'pellets', since: memory.now() })
    owl.fed = false
  }
}

function landing(tree: BirdTree) {
  const heading = Math.atan2(tree.perch.x - tree.plant.x, tree.perch.z - tree.plant.z)
  const branch = { ...tree.perch, heading }
  const ground = offset(branch, 0, step * steps)
  if (![step, step + step, step * steps].every((d) => clear(offset(branch, 0, d)))) return
  return { ...ground, heading, y: groundHeight(ground) + foot }
}

function excursion(tree: BirdTree, ground: NonNullable<ReturnType<typeof landing>>, begin: number, act: () => void) {
  let acted = false
  return (time: number, visitors: Visitor[]) => {
    const age = time - begin
    const arrival = age - journey
    if (arrival >= digging + journey) return
    const down = smoothstep(Math.min(age, journey + digging - arrival) / journey)
    const mix = (a: number, b: number) => a + (b - a) * down
    const x = mix(tree.perch.x, ground.x), z = mix(tree.perch.z, ground.z)
    const y = mix(tree.perch.y, ground.y) + arc * Math.sin(down * Math.PI)
    const peck = arrival >= 0 && arrival < digging
    if (!acted && peck && arrival >= digging * half) {
      if (nearestVisitor(ground, visitors).gap >= safe) act()
      acted = true
    }
    const turn = smoothstep((arrival - digging * half) / (digging * half))
    const heading = tree.heading + Math.atan2(Math.sin(ground.heading - tree.heading), Math.cos(ground.heading - tree.heading)) * down + turn * Math.PI * down
    return { x, z, y, heading, activity: peck ? 'gathering' : 'flying', speed: peck ? 0 : step / journey, spread: Math.sin(Math.PI * down) }
  }
}

function returnVisit(chosen: BirdTree, tree: BirdTree, returns: boolean, old: { since: number } | undefined, now: number) {
  if (!old || !returns || chosen !== tree) return false
  const days = (now - old.since) / daySeconds
  return days >= recall && days < startGrowth
}

export function cacheVisit(memory: BirdTraces, id: string, seed: number) {
  const random = seededRandom(seed + stream)
  let next = random() < odds ? wait * (1 + random()) : Infinity
  if (memory.signs.has(id)) next = Infinity
  const returns = random() < half
  let chosen: BirdTree | undefined
  let trip: ReturnType<typeof excursion> | undefined
  function plan(time: number, tree: BirdTree, walkers: Visitor[]) {
    next = time + wait
    const ground = landing(tree)
    if (!ground || nearestVisitor(ground, walkers).gap < safe) return
    const at = offset(ground, 0, bill)
    if (!clear(at)) return
    return excursion(tree, ground, time, () => {
      if (!chosen) {
        const seeds = memory.save().seedCaches ?? []
        if (memory.signs.has(id) || seeds.length >= limit || seeds.some((p) => distance(p, at) < radius)) return
        chosen = tree
        memory.signs.set(id, { at, kind: 'cache', since: memory.now() })
      }
      else {
        const old = memory.signs.get(id)
        if (old && memory.now() - old.since < daySeconds * startGrowth) memory.signs.delete(id)
      }
      next = time + wait
    })
  }
  return (time: number, tree: BirdTree, watching: boolean, weather: Weather, walkers: Visitor[]) => {
    if (trip) {
      const pose = trip(time, walkers)
      if (pose) return pose
      trip = undefined
    }
    if (!watching || weather.rain > wet || isNight(weather.hour)) return
    const old = memory.signs.get(id)
    if (chosen && !returnVisit(chosen, tree, returns, old, memory.now())) return
    if (time < next) return
    trip = plan(time, tree, walkers)
    return trip?.(time, walkers)
  }
}
