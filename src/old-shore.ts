import { onRoadsChange } from './roads.ts'
import { smoothstep } from './math/smoothstep.ts'
import type { Point } from './world.ts'
import { spit as s } from './assets/geometry/old-close.ts'
import { seededRandom } from './seeded-random.ts'
import { overlapsProp } from './scenery.ts'
import { groundHeight } from './terrain.ts'
import { distance } from './world.ts'
import { shoreEcho as shore } from './worlds/starter/layout/wildlife.ts'

const bias = 2
const half = 0.5
const seedShift = 7
const limit = 0.52
const shellChance = 0.046
const cover = 0.85

// Search downslope for each piece of the old edge. Keep breaks at steep
// steps and over roots. The second pass follows the beach at today's tide.
function line(modern: boolean) {
  const random = seededRandom(s.seed + (modern ? seedShift : 0))
  const level = modern ? shore.modern : shore.level
  const centre = shore.z + (modern ? s.modern : 0)
  const stones: { x: number, y: number, z: number, radius: number, shell: boolean }[] = []
  let guess = centre
  for (let u = -s.width; u < s.width; u += s.grain) {
    const x = shore.x + u
    let best = Infinity
    let candidate = guess
    for (let offset = -s.reach; offset <= s.reach; offset += s.sample) {
      const z = centre + offset
      const cost = Math.abs(groundHeight({ x, z }) - level) + Math.abs(z - guess) * s.pinch
      if (cost < best) {
        best = cost
        candidate = z
      }
    }
    guess = candidate
    const pile = half + half * Math.sin(u * s.band + Math.cos(u))
    if (best > limit || random() > s.pinch + pile) continue
    for (let i = 0; i < pile * s.line; i++) {
      const p = { x: x + (random() - half) * s.grain, z: guess + (random() - half) * (s.band + pile * s.scatter) }
      const radius = s.tiny + random() ** bias * s.worn
      const y = groundHeight(p)
      if (Math.abs(y - level) > limit || overlapsProp(p, radius)) continue
      if (stones.slice(-s.extent).some((q) => distance(p, q) < (radius + q.radius) * cover)) continue
      const shell = radius > s.rim && random() < shellChance
      stones.push({ ...p, y, radius, shell })
    }
  }
  return stones
}

const cache = new Map<boolean, ReturnType<typeof line>>()
onRoadsChange(() => cache.clear())

export function shingle(modern: boolean) {
  const bed = cache.get(modern) ?? line(modern)
  cache.set(modern, bed)
  return bed
}

// Tile-local, so ordinary grass blades never search the coast.
export function stoneCover(centre: Point, radius: number) {
  const near = distance(centre, shore) < radius + s.far
  if (!near) return
  const local = [...shingle(false), ...shingle(true)].filter((q) => distance(centre, q) < radius + 1)
  if (!local.length) return
  return (p: Point) => {
    let edge = 1
    for (const q of local) {
      if (Math.abs(p.x - q.x) > 1 || Math.abs(p.z - q.z) > 1) continue
      edge = Math.min(edge, distance(p, q) - q.radius)
    }
    return smoothstep((edge - s.bare) / s.halo)
  }
}
