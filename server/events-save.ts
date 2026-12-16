import { watchSites } from '../src/worlds/starter/layout/places.ts'
import { starterFireSites } from '../src/worlds/starter/layout/fire-sites.ts'
import { wildfireSizes, type IslandEvents } from '../src/wildfire.ts'
import { itemStarts } from '../src/world.ts'
import { makeItems } from './items.ts'
import { saveVersions } from './save-version.ts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

const fullTurn = 360
const isSite = (value: unknown) => starterFireSites.some((site) => site.id === value)
const isSize = (value: unknown) => typeof value === 'string' && Object.hasOwn(wildfireSizes, value)
const isCount = (value: unknown) => isNumber(value) && Number.isSafeInteger(value) && value >= 0
const isShare = (value: unknown) => isNumber(value) && value >= 0 && value <= 1

// Version 7 added the fire stations' extinguishers after the toolbox and the island event schedule.
export function migrateFireWatch(value: unknown): unknown {
  if (!isRecord(value) || value.version !== saveVersions.residentStanding || !isRecord(value.world) || !Array.isArray(value.world.items)) return value
  const saved = value.world.items as unknown[]
  const items = [...saved, ...makeItems().slice(saved.length)]
  const seed = isNumber(value.islandTime) ? Math.floor(value.islandTime) : 0
  const events: IslandEvents = { seed, nextFireAt: null, fire: null, firesOut: 0 }
  return { ...value, version: saveVersions.fireWatch, world: { ...value.world, items, events } }
}

function isHotspot(value: unknown) {
  if (!isRecord(value) || ![value.x, value.z].every(isNumber) || typeof value.caught !== 'boolean') return false
  const { heat, peak } = value
  return isShare(heat) && isShare(peak) && (heat as number) <= (peak as number)
}

export function isSavedBearing(degrees: unknown): degrees is number {
  return isNumber(degrees) && isCount(degrees) && degrees < fullTurn
}

function isFire(value: unknown, islandTime: number) {
  if (!isRecord(value) || !isCount(value.id) || !isSite(value.site) || !isSize(value.size) || typeof value.located !== 'boolean'
    || !isNumber(value.startedAt) || value.startedAt < 0 || value.startedAt > islandTime || !Array.isArray(value.hotspots)
    || (value.spreadElapsed !== undefined && (!isNumber(value.spreadElapsed) || value.spreadElapsed < 0))) return false
  if (value.bearings !== undefined && (!isRecord(value.bearings) || !Object.entries(value.bearings).every(([id, degrees]) =>
    watchSites.some((tower) => tower.id === id) && isSavedBearing(degrees)))) return false
  return value.hotspots.length === wildfireSizes[value.size as keyof typeof wildfireSizes].hotspots && value.hotspots.every(isHotspot)
}

function isBurned(value: unknown, site: unknown) {
  const count = starterFireSites.find(({ id }) => id === site)?.hotspots.length ?? 0
  return Array.isArray(value) && new Set(value).size === value.length && value.every((index) => isCount(index) && index < count)
}

function validRefuge(value: unknown, from: number, until: number) {
  if (value === undefined) return true
  return isRecord(value) && (value.side === 0 || value.side === 1) && (value.by === 0 || value.by === 1)
    && (value.moved === undefined || value.moved === true)
    && (value.grown === undefined || (value.moved === true && (value.grown === 0 || value.grown === 1)))
    && isNumber(value.at) && value.at >= from && value.at <= until
}

function isFireRecord(value: unknown, islandTime: number) {
  return isRecord(value) && isCount(value.id) && isSite(value.site) && isSize(value.size)
    && isNumber(value.endedAt) && value.endedAt >= 0 && value.endedAt <= islandTime
    && ['extinguished', 'burned-out', 'rained-out'].includes(value.outcome as string)
    && (value.burned === undefined || isBurned(value.burned, value.site))
    && validRefuge(value.refuge, value.endedAt, islandTime)
    && (value.refuge === undefined || (Array.isArray(value.burned) && value.burned.includes(0)) || value.burned === undefined)
}

// A footprint can belong to exactly one recovery clock. Each older
// entry must own some ground, so the list can never exceed 30 entries.
function validEarlier(earlier: unknown, last: unknown, islandTime: number) {
  if (earlier === undefined) return true
  if (!isRecord(last) || !Array.isArray(earlier) || earlier.length > scarLimit) return false
  let before = last
  const taken = new Set((Array.isArray(last.burned) ? last.burned : [0]).map((i) => String(last.site) + '/' + i))
  for (const record of earlier) {
    if (!isRecord(record) || !isFireRecord(record, islandTime) || Number(record.endedAt) > Number(before.endedAt) || Number(record.id) >= Number(before.id)) return false
    if (!Array.isArray(record.burned) || !record.burned.length) return false
    for (const i of record.burned) {
      const key = String(record.site) + '/' + i
      if (taken.has(key)) return false
      taken.add(key)
    }
    before = record
  }
  return true
}
const scarLimit = starterFireSites.reduce((sum, site) => sum + site.hotspots.length, 0)

export function isSavedEvents(value: unknown, islandTime: number) {
  if (!isRecord(value) || !isCount(value.seed) || !isCount(value.firesOut)) return false
  const { nextFireAt, fire, lastFire, firesOut } = value
  return (nextFireAt === null || (isNumber(nextFireAt) && nextFireAt >= 0))
    && (fire === null || (isFire(fire, islandTime) && isRecord(fire) && fire.id === (firesOut as number) + 1))
    && (lastFire === undefined || isFireRecord(lastFire, islandTime))
    && validEarlier(value.earlier, lastFire, islandTime)
}

export function isSavedExtinguisher(item: Record<string, unknown>, id: number) {
  return itemStarts[id].kind !== 'extinguisher' || item.charge === undefined || isShare(item.charge)
}
