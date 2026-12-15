import { seaTile, tileSeed } from '../sea-garden.ts'
import { seaGarden as s } from '../worlds/starter/layout/wildlife.ts'
import { distance, type Point } from '../world.ts'
import { waterDepth } from '../terrain.ts'
import { createCoastalSchool } from './coastal-school.ts'
import type { SchoolThreat } from './fish-school.ts'
import { feedingRun, weighShelf } from './feeding-grounds.ts'

// The same shelf pockets feed fish and support fronds. Only the host
// advances a live school. No cell boundary is consulted during a swim.
function choose(x: number, z: number, reserved: readonly Point[]) {
  const bank = seaTile(x, z).filter((p) => p.depth > s.swim && p.depth < s.light && reserved.every((q) => distance(q, p) > s.leave))
    .sort((a, b) => b.shelter - a.shelter)[0]
  if (!bank) return
  const site = weighShelf(bank)
  if (site.score > s.merit) return { site, key: tileSeed(x, z) }
}

export function shoalWalk(reserved: readonly Point[]) {
  const cells = new Map<number, ReturnType<typeof choose>>()
  const live = new Map<number, { group: ReturnType<typeof createCoastalSchool>, tick: number }>()
  function nearest(at: Point, stable: boolean) {
    const choices = []
    if (cells.size > s.cache) cells.clear()
    const cx = Math.floor(at.x / s.span), cz = Math.floor(at.z / s.span)
    for (let x = cx - s.radius; x <= cx + s.radius; x++) {
      for (let z = cz - s.radius; z <= cz + s.radius; z++) {
        const key = tileSeed(x, z)
        if (!cells.has(key)) cells.set(key, choose(x, z, reserved))
        const spot = cells.get(key)
        if (spot && distance(spot.site, at) < s.wake) choices.push(spot)
      }
    }
    const rank = (spot: NonNullable<ReturnType<typeof choose>>) => distance(spot.site, at) - (stable && live.has(spot.key) ? s.retention : 0)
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
      return { key, ...entry.group.frame() }
    })
  }
}
