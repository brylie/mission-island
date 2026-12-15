import type { FireRecord, FireSiteId } from '../wildfire.ts'
import { fireSite } from '../wildfire.ts'
import { scars, type BurntGround } from '../fire-ground.ts'
import { calendarRate, dawnsBetween } from '../weather.ts'
import { distance, type Point } from '../world.ts'
import { groundHeight } from '../terrain.ts'
import { starterFireSites } from '../worlds/starter/layout/fire-sites.ts'

export interface Refuge {
  side: number
  at: number
  by: number
  moved?: true
  grown?: number
}

const shoulders = ['gold cups', 'rose bells']
const positions = [-1, 1]
const probe = 0.6
const spread = 1.12
const turn = 1.413
const low = 0.05
const reach = 1.45
const gap = 0.88
const slideSeconds = 1.18
const width = 2
const natural = 3
const pause = 2

// Follow the local contour. On level ground, vary the break between sites.
function axis(p: Point, index: number) {
  const dx = groundHeight({ ...p, x: p.x + probe }) - groundHeight({ ...p, x: p.x - probe })
  const dz = groundHeight({ ...p, z: p.z + probe }) - groundHeight({ ...p, z: p.z - probe })
  return Math.hypot(dx, dz) > low ? Math.atan2(-dx, dz) : turn * index
}

export function nook(site: FireSiteId, side: number) {
  const centre = fireSite(site)
  const angle = axis(centre, starterFireSites.indexOf(centre))
  const span = spread * positions[side]
  const x = centre.x + Math.cos(angle) * span
  const z = centre.z + Math.sin(angle) * span
  return { x, z, angle, side, name: shoulders[side] }
}

export function stump(events: BurntGround, site: FireSiteId) {
  return scars(events).find((s) => s.site === site && (s.burned ?? [0]).includes(0))
}

// The previous dawn and the next one have separate owners. Repeated
// moves between dawns keep the same existing flower heads and visitor.
export function morningSide(record: FireRecord, now: number) {
  const { refuge } = record
  if (refuge) return dawnsBetween(refuge.at, now) > 0 ? refuge.side : refuge.grown
}

export function cups(record: FireRecord, now: number, side: number) {
  const age = dawnsBetween(record.endedAt, now)
  const sheltered = record.refuge?.side === side
  const bank = morningSide(record, now) === side
  return { age, sheltered, bank, flowers: age >= natural || bank }
}

// The subject carries both the age of this stem and the chosen end.
// A repeat packet must never swing an old bough back under a later fire.
export function brushChoice(events: BurntGround, now: number, player: Point, dayMinutes?: number) {
  for (const record of scars(events)) {
    const centre = fireSite(record.site)
    if (distance(centre, player) > reach + spread || !(record.burned ?? [0]).includes(0)
      || dawnsBetween(record.endedAt, now) < 1 || eventsBusy(events, record.site)) continue
    if (record.refuge && now - record.refuge.at < pause * calendarRate(dayMinutes)) continue
    for (const side of positions.keys()) {
      if (record.refuge?.side === side) continue
      const bed = nook(record.site, side)
      if (distance(player, bed) > reach || distance(player, centre) < gap || distance(player, bed) >= distance(player, nook(record.site, 1 - side))) continue
      return { record, bed, subject: width * record.id + side }
    }
  }
}

export function eventsBusy(events: BurntGround & { fire?: { site: FireSiteId } | null }, site: FireSiteId) {
  return events.fire?.site === site
}

export function folded(refuge: Refuge, seconds: number, minutes?: number) {
  const phase = (seconds - refuge.at) / (slideSeconds * calendarRate(minutes))
  return Math.max(0, Math.min(1, phase))
}

export function movingBrush(events: BurntGround, seconds: number, who: number, minutes?: number) {
  if (!events.lastFire) return
  for (const { refuge, site } of scars(events)) {
    if (refuge?.by !== who) continue
    const amount = folded(refuge, seconds, minutes)
    if (amount < 1) return { amount: Math.sin(Math.PI * amount), site }
  }
}
