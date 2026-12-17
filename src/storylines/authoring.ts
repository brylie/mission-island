import { storyFileBytes } from '../workbench-save-contract.ts'
import { storyGraph } from './graph.ts'
import { hoursPerDay } from '../weather.ts'
import { nativeResidents } from '../worlds/starter/residents/native.ts'
import { gateReasons, sampleStop } from './gates.ts'
import type { StoryDiagnostic, StoryDraft, StoryOffer, StoryRemark } from './model.ts'
import { westSteps } from './west-track.ts'
import { upgradeScene } from './scenes.ts'
import { assemble, source, storyFilenames } from './source.ts'
import { validateRules } from './validation.ts'

export { storyFilenames }
export { storyResidents } from './runtime.ts'

// Related links are editorial. Resolve them in the authoring tools only.
// Loading the game never constructs the career and story graph.
export function validateStoryDraft(value: unknown, published: StoryDraft = source): StoryDiagnostic[] {
  const issues = validateRules(value, published)
  if (issues.length) return issues
  const draft = value as StoryDraft
  const graph = storyGraph(draft)
  const ids = new Set(graph.nodes.map(({ id }) => id))
  for (const { id, related } of draft.remarks) {
    for (const key of related ?? []) {
      if (!ids.has(key)) issues.push({ severity: 'error', path: 'remarks.' + id, message: 'Unknown related moment ' + key, id: 'remark:' + id })
    }
  }
  return issues
}

const indent = 2
const utf8 = new TextEncoder()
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
  if (utf8.encode(json).byteLength > storyFileBytes) return { diagnostics: [{ severity: 'error', path: 'file', message: 'Story file is too large.' }] }
  try {
    const value: unknown = JSON.parse(json)
    if (value && typeof value === 'object' && 'scenes' in value && value.scenes && typeof value.scenes === 'object' && 'goldfinch' in value.scenes) {
      value.scenes.goldfinch = upgradeScene(value.scenes.goldfinch)
      // Older interchange files predate the trail. Keep the project's current scene.
      const installed = source.scenes['west-track']
      if (!('west-track' in value.scenes)) Object.assign(value.scenes, { 'west-track': structuredClone(installed) })
      else {
        const trail = value.scenes['west-track']
        if (trail && typeof trail === 'object' && !('signal' in trail)) Object.assign(trail, { signal: installed.signal })
      }
    }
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

export function previewOffer(offer: StoryOffer, sample: { hour: number, trust: number, kept: string[] }, title?: (id: string) => string) {
  const { schedule } = nativeResidents.find(({ id }) => id === offer.resident)!
  const spot = sampleStop(schedule, sample.hour)
  const reasons = gateReasons(offer.gates, { ...sample, stop: spot.stop, kept: (id) => sample.kept.includes(id) }, title)
  if (spot.indoors) reasons.unshift('Try another hour')
  return { eligible: !reasons.length, reasons, stop: spot.indoors ? 'indoors' : spot.stop }
}

export function joinStoryFiles(files: Record<string, string>): StoryDraft {
  const values = Object.fromEntries(Object.entries(files).map(([name, text]) => {
    if (!storyFilenames.includes(name) || typeof text !== 'string' || utf8.encode(text).byteLength > storyFileBytes) throw new Error('Unexpected story file or size.')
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

function talkRow({ id, text, weight, rain, hours, stop, tier, standing, related }: StoryRemark) {
  return { id, text, weight, rain, hours, stop, tier, standing, related }
}

function fileContent(draft: StoryDraft, name: string) {
  const { version } = draft
  if (name === 'board.json') return { version, board: draft.board.map(({ id, title, coins }) => ({ id, title, coins })) }
  if (name === 'west-track.json') {
    const scene = draft.scenes['west-track']
    const { dawns, from, until, walks } = scene
    const lines = Object.fromEntries(westSteps.map((key) => [key, scene[key]]))
    return { version, scene: 'west-track', dawns, from, until, walks, lines }
  }
  if (name === 'goldfinch.json') {
    const { lead, request, thanks, encounter, concert } = draft.scenes.goldfinch
    return { version, scene: 'goldfinch', encounter, concert, lines: { lead, request, thanks } }
  }
  if (name === 'rescue-tour.json' || name === 'farming-tour.json') {
    const career = name === 'rescue-tour.json' ? 'rescue' : 'farming'
    return { version, career, stops: draft.tours[career] }
  }
  const resident = name.split(/[-.]/)[0]
  if (name.endsWith('-talk.json')) return { version, resident, remarks: draft.remarks.filter((row) => row.resident === resident).map(talkRow) }
  return { version, resident, offers: draft.offers.filter((row) => row.resident === resident).map(sourceRow) }
}

export function splitStoryFiles(draft: StoryDraft): Record<string, string> {
  assertValid(draft)
  return Object.fromEntries(storyFilenames.map((name) => [name, JSON.stringify(fileContent(draft, name), null, indent) + '\n']))
}
