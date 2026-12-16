import { waterAt } from '../lantern-water.ts'
import { blend, clamp } from '../math/noise.ts'
import { onRoadsChange } from '../roads.ts'
import { overlapsProp } from '../scenery.ts'
import { tileSeed } from '../sea-garden.ts'
import { coastRadius, groundHeight, waterLevel } from '../terrain.ts'
import { distance, harborDock, onDock, type Point } from '../world.ts'
import { strand as s } from '../worlds/starter/layout/wildlife.ts'

const half = 0.5
const waterline = waterLevel + s.level
const dock = { x: harborDock.x, z: harborDock.firstZ }
type Station = Point & { height: number }
export type Strand = Point & { key: number, along: Point, inward: Point, path: Point[] }
const station = (x: number, z: number): Station => ({ x, z, height: groundHeight({ x, z }) - waterline })
const between = (a: Point, b: Point, t: number) => ({ x: blend(a.x, b.x, t), z: blend(a.z, b.z, t) })
const advance = (p: Point, axis: Point, step: number) => ({ x: p.x + axis.x * step, z: p.z + axis.z * step })

function crossing(a: Point, b: Point) {
  let lo = a, hi = b
  for (let k = 0; k < s.refinements; k++) {
    const mid = between(lo, hi, half)
    if (groundHeight(mid) < waterline) lo = mid
    else hi = mid
  }
  return between(lo, hi, half)
}

// Fit a short strip to the actual edge. Reject steep cliffs, narrow spits
// and runs that cut across a second inlet between successive footfalls.
function contour(centre: Point, key: number): Strand | undefined {
  const { x, z } = centre
  const dx = groundHeight({ x: x + s.slopeProbe, z }) - groundHeight({ x: x - s.slopeProbe, z })
  const dz = groundHeight({ x, z: z + s.slopeProbe }) - groundHeight({ x, z: z - s.slopeProbe })
  const length = Math.hypot(dx, dz)
  const rise = length * half / s.slopeProbe
  if (rise < s.minRise || rise > s.maxRise || onDock(centre) || distance(centre, dock) < s.dockGap) return
  const inward = { x: dx / length, z: dz / length }
  const along = { x: inward.z, z: -inward.x }
  const path = []
  let previous: Point | undefined
  for (let i = -s.segments; i <= s.segments; i++) {
    const p = advance(centre, along, i * s.pace)
    const lower = advance(p, inward, -s.search), upper = advance(p, inward, s.search)
    if (groundHeight(lower) >= waterLevel || groundHeight(upper) < waterline || waterAt(p) !== waterLevel) return
    const here = crossing(lower, upper)
    if (overlapsProp(here, s.clearance)) return
    if (previous) {
      if (distance(here, previous) > Math.hypot(s.maxStep, s.pace)) return
      const mid = between(previous, here, half)
      if (overlapsProp(mid, s.clearance)) return
      const level = groundHeight(mid) - waterLevel
      if (level < s.minimum || level > s.maximum) return
    }
    path.push(here)
    previous = here
  }
  return { ...centre, key, along, inward, path }
}

export function feedingStrip(x: number, z: number) {
  const centre = { x: (x + half) * s.span, z: (z + half) * s.span }
  if (Math.abs(coastRadius(centre) - 1) > s.coastBand) return
  const key = tileSeed(x, z)
  const candidates: [Station, Station][] = []
  function edge(a: Station, b?: Station) {
    if (b && (a.height < 0) !== (b.height < 0)) candidates.push(a.height < 0 ? [a, b] : [b, a])
  }
  const row: Station[] = []
  for (let j = s.inset; j <= s.span - s.inset; j += s.step) {
    let last: Station | undefined
    for (let i = s.inset; i <= s.span - s.inset; i += s.step) {
      const current = station(x * s.span + i, z * s.span + j)
      edge(current, last)
      edge(current, row[i])
      last = row[i] = current
    }
  }
  candidates.sort(([a], [b]) => distance(a, centre) - distance(b, centre))
  for (const [a, b] of candidates) {
    const strip = contour(crossing(a, b), key)
    if (strip) return strip
  }
}

export function strandPoint(strip: Strand, metres: number, inland = 0) {
  const t = clamp((metres / s.pace / s.segments + 1) * half) * (s.segments + s.segments)
  const at = between(strip.path[Math.floor(t)], strip.path[Math.ceil(t)], t - Math.floor(t))
  return advance(at, strip.inward, inland)
}

// Only cache immutable terrain. Replay, two clients and the Observatory
// can ask about different parts of the island in any order.
const cells = new Map<string, Strand | undefined>()
onRoadsChange(() => cells.clear())
export function strandsNear(at: Point, radius: number = s.reach) {
  const result: Strand[] = []
  for (let x = Math.floor((at.x - radius) / s.span); x <= Math.floor((at.x + radius) / s.span); x++) {
    for (let z = Math.floor((at.z - radius) / s.span); z <= Math.floor((at.z + radius) / s.span); z++) {
      const id = x + '/' + z
      if (!cells.has(id)) {
        if (cells.size >= s.cache) cells.clear()
        cells.set(id, feedingStrip(x, z))
      }
      const strip = cells.get(id)
      if (strip && distance(at, strip) <= radius) result.push(strip)
    }
  }
  return result
}
