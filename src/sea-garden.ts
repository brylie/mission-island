import { shelfLife as life } from './assets/geometry/cove-reef.ts'
import { sounding } from './soundings.ts'
import { seededRandom } from './seeded-random.ts'
import { coastRadius, coastalSurface, groundHeight, islandHeight, waterLevel, withinSkiffBoundary } from './terrain.ts'
import { starterCoastSeed } from './worlds/starter/layout/terrain.ts'
import { distance, onDock } from './world.ts'
import { kelpCove, seaGarden as s } from './worlds/starter/layout/wildlife.ts'
import { waterAt } from './lantern-water.ts'

export const tileSeed = (x: number, z: number, seed: number = starterCoastSeed) =>
  (Math.imul(x, s.east) + Math.imul(z, s.north) + Math.imul(seed, s.salt)) >>> 0

export function seaTile(x: number, z: number, seed: number = starterCoastSeed) {
  const random = seededRandom(tileSeed(x, z, seed))
  const banks = []
  for (let n = 0; n < s.samples; n++) {
    const at = { x: (x + random()) * s.span, z: (z + random()) * s.span }
    const key = Math.floor(random() * s.salt)
    const y = groundHeight(at), depth = waterLevel - y
    if (depth < -s.wrack || depth > s.floor || waterAt(at) !== waterLevel || coastRadius(at) < s.edge || !withinSkiffBoundary(at)) continue
    if (distance(at, kelpCove) < s.aisle || onDock(at)) continue
    const cover = coastalSurface(at, y)
    if (depth <= 0 && cover.sand < s.sand) continue
    const dx = groundHeight({ ...at, x: at.x + s.probe }) - y
    const dz = groundHeight({ ...at, z: at.z + s.probe }) - y
    const slope = Math.hypot(dx, dz) / s.probe
    if (slope > s.slope) continue
    const shelter = 1 - Math.min(1, slope + Math.max(0, depth - s.light) / s.floor)
    const offshore = waterLevel - islandHeight(at) >= s.light
    const bed = sounding(at)
    const rock = offshore ? bed.rock : cover.rock
    const current = offshore ? bed.current : 0
    const lee = offshore ? shelter * (1 - current * life.current) : shelter
    const heading = Math.atan2(dx, -dz)
    const form = offshore ? offshoreForm(key, current, rock, lee) : 'ribbon'
    if (!form) continue
    banks.push({ ...at, key, depth, shelter: lee, rock, heading, offshore, current, form })
  }
  return banks
}

function offshoreForm(key: number, current: number, rock: number, lee: number) {
  // Draw locally so uncrowded sand never shifts the next bank.
  const roll = seededRandom(key)()
  const meadow = Math.max(0, life.calm - current - life.bare)
  const hold = life.scattered + rock * life.stems * lee + meadow
  if (rock > life.stone && roll < rock * life.rubble) return 'shale'
  if (roll < hold) {
    if (rock > life.shoulder && current < life.flow && lee > life.flow) return 'grove'
    else return rock > life.cluster ? 'canopy' : 'tuft'
  }
  if (roll > 1 - life.shells) return 'shell'
}
