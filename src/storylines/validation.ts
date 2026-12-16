import { validBoard } from './board.ts'
import { validGoldfinch } from './scenes.ts'
import { tourError } from './tours.ts'
import { validateRemarks } from './remark-validation.ts'
import { breakPromise, initialResidents, keepFavor, trustedThreshold } from '../residents/trust.ts'
import { hoursPerDay } from '../weather.ts'
import { nativeResidents } from '../worlds/starter/residents/native.ts'
import { bindResidents } from './bind-residents.ts'
import { offerGates, prerequisites, progressReasons, sampleStop } from './gates.ts'
import type { OfferGates, StoryDiagnostic, StoryDraft, StoryOffer } from './model.ts'
import { source } from './source.ts'

const maxOffers = 128
const maxId = 48
const maxTitle = 96
const maxCopy = 500
const maxCoins = 100
const maxGoods = 3
const samplesPerHour = 60
const objectives = nativeResidents.flatMap(({ id: resident, favors }) => favors.map((favor) => ({ resident, favor })))
const editable = objectives.filter(({ favor }) => !('custom' in favor.kind))
const ids = new Set(objectives.map(({ favor }) => favor.id))
const fields = ['id', 'resident', 'title', 'offer', 'reminder', 'detail', 'next', 'coins', 'gates']

function object(value: unknown, keys: string[]): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key))
}

function integer(value: unknown, low: number, high: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= low && value <= high
}

function text(value: unknown, limit: number) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= limit && !/\p{Cc}/u.test(value)
}

function references(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= maxOffers && value.every((id) => text(id, maxId))
}

function gates(value: unknown): value is OfferGates {
  return object(value, ['trust', 'from', 'until', 'stop', 'all', 'any'])
    && integer(value.trust, 0, trustedThreshold) && integer(value.from, 0, hoursPerDay - 1)
    && integer(value.until, value.from + 1, hoursPerDay)
    && (value.stop === 'any' || value.stop === 'home' || value.stop === 'work')
    && references(value.all) && references(value.any)
}

function validId(id: unknown, owner: unknown): id is string {
  return typeof owner === 'string' && typeof id === 'string' && id.length <= maxId && /^[a-z][a-z0-9-]+$/.test(id)
    && !id.endsWith('-') && !id.includes('--') && id.startsWith(owner + '-')
}

function offerError(value: unknown, owner: string, index: number, published: StoryDraft) {
  const builtIn = editable.filter(({ resident }) => resident === owner)[index]
  const expected = published.offers.filter(({ resident }) => resident === owner)[index]
  if (!object(value, builtIn ? fields : [...fields, 'goods', 'quantity'])) return 'Missing or unexpected offer fields.'
  if (!validId(value.id, value.resident)) return 'Use a lowercase id beginning with the resident id and a hyphen.'
  if (!nativeResidents.some(({ id }) => id === value.resident)) return 'Unknown resident.'
  if (builtIn && (builtIn.favor.id !== value.id || builtIn.resident !== value.resident)) return 'Keep original offer ids, owners and order.'
  if (expected && (expected.id !== value.id || expected.resident !== value.resident)) return 'Keep published ids, owners and order.'
  if (!builtIn && ids.has(value.id)) return 'Reserved favor id.'
  if (!builtIn && (!integer(value.quantity, 1, maxGoods) || (value.goods !== 'carrots' && value.goods !== 'fish'))) return 'Choose one to three carrots or fish.'
  if (expected && !builtIn && (expected.goods !== value.goods || expected.quantity !== value.quantity)) return 'Keep published objectives for existing saves.'
  return copyError(value)
}

function copyError(value: Record<string, unknown>) {
  if (!text(value.title, maxTitle) || !text(value.offer, maxCopy) || !text(value.reminder, maxCopy)) return 'Use a title up to 96 characters and offer and reminder up to 500 characters.'
  if (![value.detail, value.next].every((s) => text(s, maxCopy) || (value.id === 'wren-swell' && s === ''))) return 'Give the crew a detail and next step up to 500 characters each.'
  if (!integer(value.coins, 0, maxCoins)) return 'Choose 0 to 100 whole coins.'
  if (!gates(value.gates)) return 'Check gates, trust (0–3), visit stop and whole-hour window (0–24).'
}

function canVisit({ resident, gates: { from, until, stop } }: StoryOffer) {
  if (stop === 'any' && from === 0 && until === hoursPerDay) return true
  const { schedule } = nativeResidents.find(({ id }) => id === resident)!
  for (let minute = from * samplesPerHour; minute < until * samplesPerHour; minute++) {
    const spot = sampleStop(schedule, minute / samplesPerHour)
    if (!spot.indoors && (stop === 'any' || spot.stop === stop)) return true
  }
  return false
}

function problems(draft: StoryDraft) {
  const errors: StoryDiagnostic[] = []
  const residents = bindResidents(draft)
  const all = new Map(residents.flatMap(({ favors }) => favors.map((favor) => [favor.id, favor] as const)))
  const rows = new Map<string, StoryOffer>()
  function error(id: string, message: string) {
    errors.push({ severity: 'error', path: 'offers.' + id, message, id })
  }
  for (const row of draft.offers) {
    if (rows.has(row.id)) error(row.id, 'Duplicate offer id.')
    rows.set(row.id, row)
    if (!canVisit(row)) error(row.id, 'No outdoor visit at this stop in that window on a normal day.')
  }
  const done = new Set<string>()
  const visiting = new Set<string>()
  function visit(id: string) {
    if (done.has(id)) return
    if (visiting.has(id)) return error(id, 'Cycle in prerequisites.')
    visiting.add(id)
    const row = rows.get(id)
    const refs = row ? [...row.gates.all, ...row.gates.any] : []
    if (new Set(refs).size !== refs.length) error(id, 'Repeated prerequisite.')
    const favor = all.get(id)!
    for (const ref of [...prerequisites(favor), ...(favor.gates?.any ?? [])]) {
      if (!all.has(ref)) error(id, 'Unknown prerequisite ' + ref)
      else if (ref === id) error(id, 'A favor cannot require itself.')
      else visit(ref)
    }
    visiting.delete(id)
    done.add(id)
  }
  for (const id of all.keys()) visit(id)
  if (errors.length) return errors
  for (const id of unreachable(residents)) error(id, 'Prerequisites or trust cannot be reached. Check earlier promises and recovery after a breach.')
  return errors
}

// Physical work can be done in the world. Check the dependencies and
// trust that can be earned in a fresh crew. Run the actual host ledger,
// including a false report and amends, so the recovery route stays open.
function unreachable(residents: ReturnType<typeof bindResidents>) {
  const state = { residents: initialResidents(residents), crewCoins: 0, islandTime: 0 }
  const left = new Set(residents.flatMap((resident) => resident.favors.map((favor) => ({ resident, favor }))))
  const kept = (id: string) => Object.values(state.residents).some((record) => record.kept.includes(id))
  let previous: number
  do {
    previous = left.size
    for (const entry of left) {
      const { resident, favor } = entry
      const record = state.residents[resident.id]
      const gates = offerGates(favor, true)
      if (gates ? progressReasons(gates, { trust: record.trust, kept }).length : !prerequisites(favor).every(kept)) continue
      if (favor.report) {
        record.active = favor.id
        breakPromise(state, resident, favor)
      }
      keepFavor(state, resident, favor)
      left.delete(entry)
    }
  } while (left.size < previous)
  return [...left].map(({ favor }) => favor.id)
}

// A long-running editor can pass the latest checked disk snapshot to protect
// newly published identities even before the next game restart.
export function validateRules(value: unknown, published: StoryDraft = source): StoryDiagnostic[] {
  if (!object(value, ['version', 'offers', 'remarks', 'tours', 'board', 'scenes']) || value.version !== 1 || !Array.isArray(value.offers)) {
    return [{ severity: 'error', path: 'version', message: 'Expected version 1, offers, remarks, tours, board and scenes.' }]
  }
  if (value.offers.length < Math.max(editable.length, published.offers.length) || value.offers.length > maxOffers) {
    return [{ severity: 'error', path: 'offers', message: 'Keep every published offer and limit the file to 128 offers.' }]
  }
  const errors = validateRemarks(value.remarks, published, nativeResidents.map(({ id }) => id))
  validateActivities(value, errors)
  const positions = new Map<string, number>()
  for (const [index, row] of (value.offers as unknown[]).entries()) {
    const owner = row && typeof row === 'object' && 'resident' in row && typeof row.resident === 'string' ? row.resident : ''
    const offset = positions.get(owner) ?? 0
    positions.set(owner, offset + 1)
    const message = offerError(row, owner, offset, published)
    if (message) errors.push({ severity: 'error', path: 'offers.' + index, message, id: row && typeof row === 'object' && 'id' in row && typeof row.id === 'string' ? row.id : undefined })
  }
  for (const { id } of nativeResidents) {
    const expected = published.offers.filter(({ resident }) => resident === id).length
    if ((positions.get(id) ?? 0) < expected) errors.push({ severity: 'error', path: id, message: 'Keep every published offer.' })
  }
  return errors.length ? errors : problems(value as unknown as StoryDraft)
}

function validateActivities(value: Record<string, unknown>, errors: StoryDiagnostic[]) {
  if (!validBoard(value.board)) errors.push({ severity: 'error', path: 'board', message: 'Keep board IDs and order. Use titles up to 64 characters and 0 to 100 whole coins.' })
  if (!object(value.scenes, ['goldfinch']) || !validGoldfinch(value.scenes.goldfinch)) {
    errors.push({ severity: 'error', path: 'scenes.goldfinch', message: 'Keep all three Goldfinch lines. Use up to 160 characters per line without quotes.' })
  }
  if (!object(value.tours, ['rescue', 'farming'])) errors.push({ severity: 'error', path: 'tours', message: 'Keep the rescue and farming tours.' })
  else {
    for (const career of ['rescue', 'farming'] as const) {
      const message = tourError(career, value.tours[career])
      if (message) errors.push({ severity: 'error', path: 'tours.' + career, message })
    }
  }
}
