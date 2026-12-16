import { soundings as s } from './worlds/starter/layout/soundings.ts'
import { clamp, valueNoise } from './math/noise.ts'
import { smoothstep } from './math/smoothstep.ts'
import type { Point } from './world.ts'
import { shoreStations, starterCoastSeed } from './worlds/starter/layout/terrain.ts'
import { kelpCove } from './worlds/starter/layout/wildlife.ts'

const floor = shoreStations.seabed.y
const noise = (x: number, z: number, band: number) => valueNoise(x, z, 1, starterCoastSeed + band, 1, false)

// Rotate and bend the grain before cutting channels through it. The same
// bedding gives exposed shoulders gravel and the lee of a ridge softer sand.
function sample(x: number, z: number) {
  const reach = noise(x / s.reach, z / s.reach, s.reach)
  const bend = noise(x / s.warp, z / s.warp, s.warp)
  const u = x * s.along - z * s.across
  const v = x * s.across + z * s.along + s.bend * bend
  const bar = noise(u / s.sweep, v / s.ledge, s.ledge)
  const grit = noise(u / s.ledge, v / s.flake, s.bend)
  const stone = smoothstep((bar + (reach - s.part) * s.part - s.cut) / s.bank)
  const keep = smoothstep((Math.hypot(x - kelpCove.x, z - kelpCove.z) - s.protect) / s.blend)
  const relief = s.sand + s.drift * reach + stone * (s.sill * reach + s.rubble * grit) + grit * s.sand
  return { x, z, y: Math.min(s.ceiling, floor + relief * keep), rock: keep * stone * (s.stone + grit * s.bank), current: bend }
}

// A fixed ring of vertex samples, local to this process. Eviction changes
// only computation cost. Camera and fish share the a-d mesh diagonal.
const nodes = new Array<ReturnType<typeof sample> | undefined>(s.cache * s.cache)
export function bedNode(x: number, z: number) {
  const index = (x & (s.cache - 1)) + (z & (s.cache - 1)) * s.cache
  const node = nodes[index]
  if (node && node.x === x && node.z === z) return node
  const next = sample(x, z)
  nodes[index] = next
  return next
}

export function sounding(p: Point) {
  const x = Math.floor(p.x), z = Math.floor(p.z)
  const u = p.x - x, v = p.z - z
  const a = bedNode(x, z), d = bedNode(x + 1, z + 1)
  const m = u >= v ? bedNode(x + 1, z) : bedNode(x, z + 1)
  const first = 1 - Math.max(u, v), last = Math.min(u, v), middle = Math.abs(u - v)
  return {
    y: a.y * first + d.y * last + m.y * middle,
    rock: a.rock * first + d.rock * last + m.rock * middle,
    current: clamp(a.current * first + d.current * last + m.current * middle),
  }
}
