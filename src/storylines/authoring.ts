import type { FavorDefinition, ResidentDefinition } from '../residents/definition.ts'
import { hoursPerDay } from '../weather.ts'
import { nativeResidents } from '../worlds/starter/residents/native.ts'
import { gateReasons, sampleStop } from './gates.ts'
import type { StoryDiagnostic, StoryDraft, StoryOffer } from './model.ts'
import { assemble, offerFields, source, storyFilenames } from './source.ts'
import { fixedNeeds, validateStoryDraft } from './validation.ts'

export { storyFilenames, validateStoryDraft }
const indent = 2
const maxLength = 1000000
const defaultCoins = 5

export function storyDraft(): StoryDraft {
  return structuredClone(source)
}

export function newStoryOffer(resident: string, id: string): StoryOffer {
  return {
    id,
    resident,
    title: 'A fish for supper',
    coins: defaultCoins,
    offer: '“Could you bring one fish for supper?”',
    reminder: '“One fish will be plenty.”',
    detail: 'Bring one fish for supper.',
    next: 'Catch a fish at the dock and return to the resident.',
    gates: { all: [], any: [], trust: 0, stop: 'any', from: 0, until: hoursPerDay },
    goods: 'fish',
    quantity: 1,
  }
}

export function parseStoryDraft(json: string): { draft?: StoryDraft, diagnostics: StoryDiagnostic[] } {
  if (json.length > maxLength) return { diagnostics: [{ severity: 'error', path: 'file', message: 'Story file is too large.' }] }
  try {
    const value: unknown = JSON.parse(json)
    const diagnostics = validateStoryDraft(value)
    return diagnostics.length ? { diagnostics } : { diagnostics, draft: value as StoryDraft }
  }
  catch {
    return { diagnostics: [{ severity: 'error', path: 'file', message: 'Invalid story JSON.' }] }
  }
}

function assertValid(draft: StoryDraft) {
  const [issue] = validateStoryDraft(draft)
  if (issue) throw new Error(issue.path + ' · ' + issue.message)
}

export function serializeStoryDraft(draft: StoryDraft) {
  assertValid(draft)
  return JSON.stringify(draft, null, indent) + '\n'
}

export function previewOffer(offer: StoryOffer, sample: { hour: number, trust: number, kept: string[] }) {
  const { schedule } = nativeResidents.find(({ id }) => id === offer.resident)!
  const spot = sampleStop(schedule, sample.hour)
  const reasons = gateReasons(offer.gates, { ...sample, stop: spot.stop, kept: (id) => sample.kept.includes(id) })
  if (spot.indoors) reasons.push('The resident is indoors.')
  return { eligible: !reasons.length, reasons, stop: spot.indoors ? 'indoors' : spot.stop }
}

function goodsFavor(row: StoryOffer): FavorDefinition {
  return {
    ...offerFields(row),
    id: row.id,
    trust: 1,
    requires: fixedNeeds(row.id),
    kind: { goods: row.goods!, quantity: row.quantity! },
  }
}

// Both the host registry and a draft view use the same compilation. Retain
// custom favor objects by identity because world hooks grant them directly.
export function storyResidents(draft: StoryDraft = source): readonly ResidentDefinition[] {
  assertValid(draft)
  const rows = new Map(draft.offers.map((row) => [row.id, row]))
  return nativeResidents.map((resident) => {
    const extra = draft.offers.filter((row) => row.resident === resident.id && row.goods)
    if (draft === source && !extra.length) return resident
    const favors = resident.favors.map((favor) => {
      const row = rows.get(favor.id)
      return row ? { ...favor, ...offerFields(row) } : favor
    })
    return { ...resident, favors: [...favors, ...extra.map(goodsFavor)] }
  })
}

export function joinStoryFiles(files: Record<string, string>): StoryDraft {
  const values = Object.fromEntries(Object.entries(files).map(([name, text]) => {
    if (!storyFilenames.includes(name) || typeof text !== 'string' || text.length > maxLength) throw new Error('Unexpected story file or size.')
    return [name, JSON.parse(text) as unknown]
  }))
  const draft = assemble(values)
  assertValid(draft)
  return draft
}

// Stable field order keeps unrelated files byte-identical after an import.
function sourceRow({ id, title, coins, offer, reminder, detail, next, gates, goods, quantity }: StoryOffer) {
  const { all, any, trust, stop, from, until } = gates
  return { id, title, coins, offer, reminder, detail, next, gates: { all, any, trust, stop, from, until }, goods, quantity }
}

export function splitStoryFiles(draft: StoryDraft): Record<string, string> {
  assertValid(draft)
  return Object.fromEntries(storyFilenames.map((name) => {
    const resident = name.split('.')[0]
    const offers = draft.offers.filter((row) => row.resident === resident).map(sourceRow)
    return [name, JSON.stringify({ version: draft.version, resident, offers }, null, indent) + '\n']
  }))
}
