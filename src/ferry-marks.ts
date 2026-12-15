import { ferryStages, type FerryRepair } from './ferry-repair.ts'
import type { RepairMaterial } from './materials-work.ts'

export const markCount = ferryStages.reduce((sum, step) => sum + step.crates, 0)
export type LandingMark = RepairMaterial | 'freight'

// Each pair is a single stage. Fitted parts come first within a pair,
// matching the stack in the yard. Old hauls have no fitted records.
export function landingMarks({ stage, ledger }: FerryRepair) {
  const marks: LandingMark[] = []
  for (const [k, step] of ferryStages.entries()) {
    if (k > stage) break
    const entry = ledger[k]
    const given = entry?.crates.reduce((a, b) => a + b, 0) ?? 0
    const count = k < stage ? step.crates : Math.min(step.crates, given)
    for (let i = 0; i < count; i++) marks.push(entry?.fitted?.[i]?.material ?? 'freight')
  }
  return marks
}
