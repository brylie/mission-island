import { seededRandom } from '../seeded-random.ts'
import { withinSkiffBoundary, waterLevel, waterDepth, islandHeight } from '../terrain.ts'
import { waterAt } from '../lantern-water.ts'
import { seaTile, tileSeed } from '../sea-garden.ts'
import { seaGarden as s } from '../worlds/starter/layout/wildlife.ts'
import { distance, type Point } from '../world.ts'
import { createCoastalSchool } from './coastal-school.ts'
import type { SchoolThreat } from './fish-school.ts'
import { feedingRun, weighShelf } from './feeding-grounds.ts'

// The same shelf pockets feed fish and support fronds. Only the host
// advances a live school. No cell boundary is consulted during a swim.
export function shoalSite(x: number, z: number, reserved: readonly Point[]) {
  const bank = seaTile(x, z).filter((p) => !p.offshore && p.depth > s.swim && p.depth < s.light && reserved.every((q) => distance(q, p) > s.leave))
    .sort((a, b) => b.shelter - a.shelter)[0]
  const key = tileSeed(x, z)
  if (bank) {
    const site = weighShelf(bank)
    if (site.score > s.merit) return { site, key }
  }
  // Keep the offshore admission roll even above a new submerged ridge.
  // The actual contour, including the ridge, steers the feeding run.
  const roll = seededRandom(key ^ s.salt)
  if (roll() >= s.openChance) return
  const p = { x: (x + roll()) * s.span, z: (z + roll()) * s.span }
  if (!withinSkiffBoundary(p) || waterAt(p) !== waterLevel || waterLevel - islandHeight(p) < s.light
    || reserved.some((q) => distance(p, q) <= s.leave)) return
  return { site: weighShelf(p), key }
}

export function shoalWalk(reserved: readonly Point[]) {
  const cells = new Map<number, ReturnType<typeof shoalSite>>()
  const live = new Map<number, { group: ReturnType<typeof createCoastalSchool>, tick: number }>()
  function nearest(at: Point, stable: boolean) {
    const choices = []
    if (cells.size > s.cache) cells.clear()
    const cx = Math.floor(at.x / s.span), cz = Math.floor(at.z / s.span)
    for (let x = cx - s.radius; x <= cx + s.radius; x++) {
      for (let z = cz - s.radius; z <= cz + s.radius; z++) {
        const key = tileSeed(x, z)
        if (!cells.has(key)) cells.set(key, shoalSite(x, z, reserved))
        const spot = cells.get(key)
        if (spot && distance(spot.site, at) < s.wake) choices.push(spot)
      }
    }
    const rank = (spot: NonNullable<ReturnType<typeof shoalSite>>) => distance(spot.site, at) - (stable && live.has(spot.key) ? s.retention : 0)
    return choices.sort((a, b) => rank(a) - rank(b)).slice(0, s.perGuest)
  }
  return (guests: readonly Point[], threats: SchoolThreat[], target?: number) => {
    const wanted = new Map(guests.flatMap((at) => nearest(at, target === undefined)).map((spot) => [spot.key, spot.site]))
    for (const key of live.keys()) if (!wanted.has(key)) live.delete(key)
    if (!wanted.size) return
    return Array.from(wanted).sort(([a], [b]) => a - b).map(([key, site]) => {
      let entry = live.get(key)
      if (!entry || (target !== undefined && entry.tick > target)) {
        entry = { group: createCoastalSchool(key, site, waterDepth, feedingRun(site)), tick: 0 }
        live.set(key, entry)
      }
      const until = target ?? entry.tick + 1
      while (entry.tick < until) {
        entry.group.step(threats)
        entry.tick++
      }
      return { key, home: { x: site.x, z: site.z }, ...entry.group.frame() }
    })
  }
}
