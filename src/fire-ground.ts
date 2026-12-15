import { daySeconds } from './weather.ts'
import { starterFireSites } from './worlds/starter/layout/fire-sites.ts'
import { recoveryStage } from './lookout-recovery.ts'
import { fireSite, type FireRecord, type FireSiteId, type IslandEvents } from './wildfire.ts'
import type { Point } from './world.ts'

export type BurntGround = Pick<IslandEvents, 'lastFire' | 'earlier'>
export type GroundAge = ReturnType<typeof recoveryStage>
export interface Patch extends Point {
  stage: GroundAge
  index: number
  site: FireSiteId
  event: number
}

export function scars({ lastFire, earlier }: BurntGround) {
  return lastFire ? [lastFire, ...earlier ?? []] : []
}

// A later spot can take out a single sapling from an older stand.
// Old games only knew their most recent event, sometimes without a footprint.
export function rememberFire(events: BurntGround, current: FireRecord) {
  const overlap = new Set(current.burned ?? [0])
  const keep: FireRecord[] = []
  for (const record of scars(events)) {
    const burned = (record.burned ?? [0]).filter((i) => record.site !== current.site || !overlap.has(i))
    if (!burned.length) continue
    const saved = { ...record, burned }
    if (!burned.includes(0)) delete saved.refuge
    keep.push(saved)
  }
  if (keep.length) events.earlier = keep
  else delete events.earlier
  events.lastFire = current
}

export function regrowth(events: BurntGround, seconds: number) {
  const patches: Patch[] = []
  for (const record of scars(events)) {
    const site = fireSite(record.site)
    const stage = recoveryStage(record.endedAt, seconds)
    for (const index of record.burned ?? [0]) {
      const [dx, dz] = site.hotspots[index]
      patches.push({ x: site.x + dx, z: site.z + dz, stage, index, site: site.id, event: record.id })
    }
  }
  return patches
}

const across = 2.04
const aspect = 0.85
const edge = 0.18
const faded = 0.62

const width = starterFireSites[0].hotspots.length
export const footprint = (spot: Patch) => ({ ...spot, identity: spot.event * width + spot.index, rx: across, rz: across * aspect })

// Thin the exact same clumps at each return. All terrain offsets use metres.
// Outside these footprints the seeded terrain generator runs unchanged.
export function underAsh(point: Point, nearby: readonly Patch[]) {
  let gain = 1
  for (const spot of nearby) {
    const d = Math.hypot((point.x - spot.x) / across, (point.z - spot.z) / (across * aspect))
    const bare = spot.stage === 'shoots' ? edge : spot.stage === 'established' ? faded : 0
    gain = Math.min(gain, Math.max(bare, 1 + (d - 1) / edge))
  }
  return gain
}

// The outer ovals overlap. A retained older patch must not hide a
// younger neighbour growing back below its rim.
const stages = ['ash', 'shoots', 'established']
export function youngerEdges(patches: readonly Patch[], stage: GroundAge) {
  return patches.filter((p) => stages.indexOf(p.stage) < stages.indexOf(stage)
    && patches.some((q) => q.site === p.site && q.stage === stage && Math.hypot((p.x - q.x) / across, (p.z - q.z) / (across * aspect)) < 1 + 1))
}

export function scarsIn(patches: readonly Patch[], x: number, z: number, width: number, radius = across) {
  return patches.filter((p) => p.x >= x - radius && p.z >= z - radius && p.x <= x + width + radius && p.z <= z + width + radius)
}

// Advance at dawn, never at the network snapshot rate. Include footprint
// and origin so a new save or a Workbench seek can reuse the same event id.
export function scarCache() {
  let key = ''
  let patches: Patch[] = []
  return (events?: BurntGround, seconds = 0) => {
    const current = events?.lastFire
      ? Math.floor(seconds / daySeconds) + '/' + scars(events).map((f) =>
        [f.id, f.site, f.endedAt, (f.burned ?? [0]).join('.')].join(':')).join('/')
      : ''
    if (key !== current) {
      key = current
      const next = events ? regrowth(events, seconds) : []
      if (!sameSoil(patches, next)) patches = next
    }
    return patches
  }
}

export function changedPatches(before: Patch[], after: Patch[]) {
  const removed = (left: Patch[], right: Patch[]) => left.filter((a) => !right.some((b) => samePoint(a, b)))
  return removed(before, after).concat(removed(after, before))
}

function samePoint(a: Patch, b: Patch) {
  return a.event === b.event && a.site === b.site && a.index === b.index && a.stage === b.stage
}

function sameSoil(a: Patch[], b: Patch[]) {
  return a.length === b.length && a.every((patch, i) => samePoint(patch, b[i]))
}
