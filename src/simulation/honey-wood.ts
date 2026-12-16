import { logPoint } from '../highwood-solids.ts'
import { honeyWood as h } from '../assets/geometry/honey-wood.ts'
import { standingPlants } from '../highwood-standing.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { seededRandom } from '../seeded-random.ts'
import { daylight, hoursFromShower } from '../weather.ts'
import { distance, type Point } from '../world.ts'
import { highwoodGroundAt } from '../worlds/starter/highwood-habitat.ts'
import type { Planting } from '../worlds/starter/highwood-planting.ts'
import type { Weather } from '../protocol.ts'

export interface WoodVisit { seed: number, growth: number, travel: number, out: number }
export interface Colony extends Point {
  plant: Planting
  seed: number
  start: number
  damp: number
  delay: number
  beetle: boolean
  woodlouse: boolean
}

let previous: readonly Planting[] | undefined
const cells = new Map<string, Colony[]>()
const sites = new Map<number, Colony>()
const cell = (x: number, z: number) => x + '/' + z

export function colonies() {
  const plants = standingPlants()
  if (plants === previous) return sites
  previous = plants
  cells.clear()
  sites.clear()
  for (const plant of plants) {
    if (plant.species !== 'deadfall-log') continue
    const seed = (Math.imul(Math.round(plant.x * h.scale), h.xSalt) ^ Math.imul(Math.round(plant.z * h.scale), h.zSalt)) >>> 0
    const random = seededRandom(seed)
    const { wetness, exposure } = highwoodGroundAt(plant)
    const shade = 1 - exposure
    const damp = wetness * h.damp + shade * (1 - h.damp)
    if (random() > h.base + h.gain * damp) continue
    const start = h.from + random() * h.spread
    const delay = h.first + random() * h.delay * (1 - damp)
    const beetle = random() < h.hatch
    const site = { ...logPoint(plant, start), plant, seed, start, delay, damp, beetle, woodlouse: !beetle && damp >= h.woodlouse.damp }
    sites.set(seed, site)
    const key = cell(Math.floor(site.x / h.cell), Math.floor(site.z / h.cell))
    const local = cells.get(key) ?? []
    local.push(site)
    cells.set(key, local)
  }
  return sites
}

export function flush(site: Colony, since: number) {
  const age = since - site.delay
  const lasts = h.dry + site.damp * h.hold
  return smoothstep(age / h.fill) * (1 - smoothstep((age - lasts) / h.dry))
}

function around(p: Point) {
  const x = Math.floor(p.x / h.cell), z = Math.floor(p.z / h.cell)
  const near: Colony[] = []
  for (let i = x - 1; i <= x + 1; i++) for (let j = z - 1; j <= z + 1; j++) {
    for (const site of cells.get(cell(i, j)) ?? []) if (distance(p, site) < h.wake) near.push(site)
  }
  return near.sort((a, b) => distance(p, a) - distance(p, b)).slice(0, h.perWalker)
}

export function woodVisits() {
  const active = new Map<Colony, { quiet: number, out: number, clock: number }>()
  return (people: Point[], now: number, weather: Weather, dt: number, observing: boolean) => {
    const since = hoursFromShower(now)
    if (!people.length || !Number.isFinite(since)) {
      active.clear()
      return []
    }
    colonies()
    const near = new Set(people.flatMap(around))
    for (const site of active.keys()) if (!near.has(site)) active.delete(site)
    const visits: WoodVisit[] = []
    for (const site of near) {
      const growth = flush(site, since)
      if (!growth) {
        active.delete(site)
        continue
      }
      const state = active.get(site) ?? { quiet: 0, out: 0, clock: site.seed % h.cell }
      const startled = !observing && people.some((p) => distance(p, site) < h.shy)
      state.quiet = startled ? 0 : state.quiet + dt
      const light = daylight(weather.hour)
      const awake = site.beetle ? light > h.light : site.woodlouse && light > h.woodlouse.twilight && light < h.woodlouse.shade
      const explore = awake && state.quiet > h.resume && weather.rain < h.patrol
      state.out = Math.max(0, Math.min(1, state.out + dt * (explore ? h.return : -h.alarm)))
      state.clock += dt * state.out
      active.set(site, state)
      visits.push({ seed: site.seed, growth, out: state.out, travel: state.clock })
    }
    return visits
  }
}
