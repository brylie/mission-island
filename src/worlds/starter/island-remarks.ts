import { source } from '../../storylines/source.ts'
import type { StoryDraft } from '../../storylines/model.ts'
import type { Remark, RemarkContext } from '../../residents/definition.ts'
import { charterCount } from '../../ferry-charter.ts'
import { secondIslandGoal } from '../../jobs.ts'
import { dawnsBetween } from '../../weather.ts'

const fireRecoveryDawns = 3
const nearFerryReadinessOrders = secondIslandGoal - 1
const notableAerialSurveyCount = 3

const others = (context: RemarkContext, id: string) => context.resident.id !== id
const kept = ({ state }: RemarkContext, resident: string, favor: string) => Boolean(state.residents[resident]?.kept.includes(favor))
const brokenWith = ({ state, resident }: RemarkContext, id: string) => resident.id !== id && state.residents[id]?.breach?.amended === false

// World events are keyed by stable line id. Authors edit speech and filters,
// while the host retains the event checks, including who may tell the story.
interface Script { label: string, when: (context: RemarkContext) => boolean }

export const remarkScripts: Readonly<Record<string, Script>> = {
  'island-smoke': { label: 'Lookout fire is active', when: ({ state }) => state.mission === 'fire' },
  'island-flatbed': { label: 'Starter delivery is active', when: ({ state }) => state.mission === 'delivery' },
  'island-ash': { label: 'Fewer than three dawns since clearing the fire', when: ({ state }) => state.lookoutFireClearedAt !== undefined && dawnsBetween(state.lookoutFireClearedAt, state.islandTime) < fireRecoveryDawns },
  'island-crew': { label: 'At least one board order complete', when: ({ state }) => state.jobs.completed >= 1 },
  'island-petition': { label: 'One charter mark still needed', when: ({ state }) => charterCount(state) === nearFerryReadinessOrders },
  'island-busy': { label: 'An active board order', when: ({ state }) => state.jobs.active !== null },
  'island-ridge': { label: 'Aviation qualified', when: ({ state }) => state.aviation.qualified },
  'island-survey': { label: 'Three or more aerial surveys', when: ({ state }) => (state.aviation.aerial?.length ?? 0) >= notableAerialSurveyCount },
  'island-carrots': {
    label: 'Ripe carrots on the farm',
    when: ({ state }) => state.farm.some((stage, i) => stage === 'ripe' && (state.farmstead?.beds[i].crop ?? 'carrot') === 'carrot'),
  },
  'island-stew': { label: 'Another resident after Mara’s supper', when: (c) => others(c, 'mara') && kept(c, 'mara', 'mara-supper') },
  'island-display': { label: 'Another resident after Ines’s display', when: (c) => others(c, 'ines') && kept(c, 'ines', 'ines-display') },
  'island-load': { label: 'Another resident after Bram’s staging', when: (c) => others(c, 'bram') && kept(c, 'bram', 'bram-staging') },
  'island-praise': { label: 'Another resident after gate repair, while the gate is not swollen', when: (c) => others(c, 'wren') && kept(c, 'wren', 'wren-gate') && c.state.gateRepair.swelling === undefined },
  'island-upset': { label: 'Another resident while Wren awaits amends', when: (c) => brokenWith(c, 'wren') },
}

export function sharedRemarks(draft: StoryDraft): readonly Remark[] {
  return draft.remarks.filter(({ resident }) => resident === 'island').map((line) => ({
    ...line,
    when: remarkScripts[line.id]?.when,
  }))
}

export const islandRemarks = sharedRemarks(source)
