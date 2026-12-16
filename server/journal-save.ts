import { schoolBoat } from '../src/worlds/starter/walk-stories.ts'
import { isWalk, type Walk } from '../src/curiosity-sites.ts'
import { journalEntry } from '../src/journal/catalog.ts'
import { emptyJournal, placeName, type Journal, type JournalNote } from '../src/journal/journal.ts'
import { isOutingId, outingSubjects, type OutingId } from '../src/journal/outing.ts'
import { spawns } from '../src/world.ts'

const outingAliases = new Map<string, OutingId>([
  ['driftwood-edge', 'biome:driftwood-edge'],
  ['foxglove', 'sight:foxglove'],
  ['limpet', 'sight:limpet'],
  ['clover', 'sight:clover'],
  ['hare-grazing', 'sight:hare/grazing'],
  ['hare-sheltering', 'sight:hare/sheltering'],
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function within(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max
}

function isNote(value: unknown, islandTime: number): value is JournalNote {
  return isRecord(value) && within(value.t, islandTime)
    && (value.by === undefined || (within(value.by, spawns.length - 1) && Number.isInteger(value.by)))
    && (value.at === undefined || (typeof value.at === 'string' && Boolean(placeName(value.at))))
    && (value.rain === undefined || within(value.rain, 1))
}

function runnerDetails(walks: Record<string, unknown>, now: number, visited: Walk[]) {
  const { wheels, windStory, replies } = walks
  if (wheels === undefined) return windStory === undefined
  const pair = 2
  if (!visited.includes('birds') || !Array.isArray(wheels) || wheels.length !== pair || !wheels.some(Boolean)) return false
  for (const turn of wheels) {
    if (turn === null) continue
    if (!isRecord(turn) || !within(turn.by, spawns.length - 1) || !Number.isInteger(turn.by)
      || !within(turn.spinAt, now) || !within(turn.freeAt, turn.spinAt)
      || !Object.keys(turn).every((key) => ['by', 'freeAt', 'spinAt'].includes(key))) return false
  }
  return windStory === undefined || (windStory === true && wheels.every(Boolean) && Array.isArray(replies) && replies.includes('birds'))
}

function supportingDetails(walks: Record<string, unknown>, now: number, visited: Walk[]) {
  const { swingAt, star, bloom } = walks
  return (swingAt === undefined || (within(swingAt, now) && visited.includes('house')))
    && (star === undefined || (star === true && visited.includes('arch')))
    && (bloom === undefined || (bloom === true && visited.includes('garden')))
}

function walkPage(value: unknown, now: number) {
  if (!isRecord(value)) return false
  const { heard, visited, replies, ribbons } = value
  const list = (v: unknown): v is unknown[] => Array.isArray(v) && new Set(v).size === v.length
  if (!list(heard) || !heard.every(isWalk) || !list(visited) || !visited.every(isWalk)) return false
  if (replies !== undefined && (!list(replies) || !replies.every((id) => isWalk(id) && heard.includes(id) && visited.includes(id)))) return false
  if (!list(ribbons) || !ribbons.every((seat) => within(seat, spawns.length - 1) && Number.isInteger(seat))) return false
  return (value.schoolBoat === undefined || (value.schoolBoat === true && replies?.includes('landing') && schoolBoat({ heard, visited })))
    && (!ribbons.length || visited.includes('tree'))
    && supportingDetails(value, now, visited) && runnerDetails(value, now, visited)
    && Object.keys(value).every((key) => ['heard', 'visited', 'replies', 'schoolBoat', 'ribbons', 'swingAt', 'star', 'bloom', 'wheels', 'windStory'].includes(key))
}

function isSavedJournal(value: Record<string, unknown>, islandTime: number): value is Record<string, unknown> & Journal {
  if (value.version !== 1 || typeof value.heardMara !== 'boolean' || !isRecord(value.entries)) return false
  if (value.walks !== undefined && !walkPage(value.walks, islandTime)) return false
  return Object.entries(value.entries).every(([id, entry]) => {
    if (!journalEntry(id) || !isRecord(entry)) return false
    const { first, outing } = entry
    if (first === undefined && outing === undefined) return id.startsWith('place:')
    return (first === undefined || isNote(first, islandTime))
      && (outing === undefined || (isOutingId(id) && isNote(outing, islandTime)))
  })
}

function fromOuting(value: Record<string, unknown>, islandTime: number) {
  if (typeof value.heardMara !== 'boolean' || !Array.isArray(value.records)) return undefined
  const journal = emptyJournal()
  journal.heardMara = value.heardMara
  for (const entry of value.records) {
    if (!isRecord(entry) || typeof entry.id !== 'string') return undefined
    const id = outingAliases.get(entry.id) ?? entry.id
    if (!journalEntry(id) || journal.entries[id] || (!isOutingId(id) && !id.startsWith('place:'))) return undefined
    const { seen } = entry
    if (seen === undefined && id.startsWith('place:')) {
      journal.entries[id] = {}
      continue
    }
    if (!isRecord(seen) || !within(seen.time, islandTime) || !within(seen.rain, 1)) return undefined
    const note = { t: seen.time, rain: seen.rain }
    journal.entries[id] = isOutingId(id) ? { outing: { ...note, at: outingSubjects[id].at } } : { first: note }
  }
  return journal
}

// Both old branches used the same world key. Only this adapter reads their unversioned shapes.
export function readJournal(value: unknown, islandTime: number): Journal | undefined {
  if (!isRecord(value)) return undefined
  if ('version' in value) return isSavedJournal(value, islandTime) ? value : undefined
  if ('records' in value || 'heardMara' in value) return fromOuting(value, islandTime)
  const journal = emptyJournal()
  for (const [id, note] of Object.entries(value)) {
    if (!journalEntry(id) || !isNote(note, islandTime) || note.by === undefined || !Number.isInteger(note.t)) return undefined
    journal.entries[id] = { first: note }
  }
  return journal
}
