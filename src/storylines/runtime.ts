import type { FavorDefinition, ResidentDefinition } from '../residents/definition.ts'
import { nativeResidents } from '../worlds/starter/residents/native.ts'
import type { StoryDraft, StoryOffer } from './model.ts'
import { offerFields, source } from './source.ts'
import { fixedNeeds, validateRules } from './validation.ts'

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
  const [issue] = validateRules(draft)
  if (issue) throw new Error(issue.path + ' · ' + issue.message)
  const rows = new Map(draft.offers.map((row) => [row.id, row]))
  return nativeResidents.map((resident) => {
    const extra = draft.offers.filter((row) => row.resident === resident.id && row.goods)
    if (draft === source && !extra.length) return resident
    const favors = resident.favors.map((favor) => {
      const row = rows.get(favor.id)
      return row ? { ...favor, ...offerFields(row) } : favor
    })
    const remarks = draft.remarks.filter((line) => line.resident === resident.id)
    return { ...resident, remarks, favors: [...favors, ...extra.map(goodsFavor)] }
  })
}
