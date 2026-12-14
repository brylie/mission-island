import type { InteractionOption, InteractionPolicies } from '../interactions/definition.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { walkingHeight } from '../terrain.ts'
import type { ResidentDefinition } from './definition.ts'
import { activeFavor, isCustom, openOffer, pendingReport } from './favors.ts'
import { atResident, residentAt } from './schedule.ts'

const residentAimHeightM = 1.31
const residentAimRadiusM = 0.69

export const residentActions = {
  'talk': 'explicit',
  'accept-favor': 'explicit',
  'hand-over': 'explicit',
  'report-sound': 'explicit',
  'report-fault': 'explicit',
} as const satisfies InteractionPolicies
export type ResidentAction = keyof typeof residentActions

interface ResidentOptions { talk: InteractionOption<ResidentAction>[], accept: InteractionOption<ResidentAction>[] }

function residentTarget(resident: ResidentDefinition, state: Snapshot) {
  const spot = residentAt(resident.schedule, state)
  return { name: resident.identity.name, at: { x: spot.x, y: walkingHeight(spot) + residentAimHeightM, z: spot.z }, radius: residentAimRadiusM }
}

function handOver(resident: ResidentDefinition, state: Snapshot, player: Player, subject: number): InteractionOption<ResidentAction> | undefined {
  const favor = activeFavor(resident, state)
  if (favor && 'notes' in favor.kind && favor.kind.notes.every((id) => state.journal.entries[id]?.first)) {
    return { action: 'hand-over', subject, favor: favor.id, key: 'E', label: `Show field notes to ${resident.identity.name}`, ...residentTarget(resident, state) }
  }
  if (!favor || !('goods' in favor.kind)) return undefined
  const { goods, quantity } = favor.kind
  if (player.goods[goods] < quantity) return undefined
  const noun = goods === 'carrots' && quantity === 1 ? 'carrot' : goods
  return { action: 'hand-over', subject, favor: favor.id, key: 'E', label: `Give ${quantity} ${noun} to ${resident.identity.name}`, ...residentTarget(resident, state) }
}

function acceptance(id: string, name: string) {
  if (id === 'mara-supper') return 'Offer to bring carrots'
  if (id === 'kit-sail') return 'Offer to deliver the crate'
  return `Agree to help ${name}`
}

// A resident never takes E away from a service: the reticle on a resident picks them, and a bare press
// near the job board or the market still uses it. A hand-in comes before talking once the player
// carries what was asked for. Agreeing has no place in the world: the conversation offers it, so the
// reticle never has to choose between two prompts on one person. The subject is the registry index.
export function residentInteractions(registry: readonly ResidentDefinition[], state: Snapshot, player: Player): ResidentOptions {
  const options: ResidentOptions = { talk: [], accept: [] }
  for (const [subject, resident] of registry.entries()) {
    if (!atResident(resident, state, player)) continue
    const { name } = resident.identity
    const talk: InteractionOption<ResidentAction> = { action: 'talk', subject, key: 'E', label: `Talk to ${name}`, ...residentTarget(resident, state) }
    const offer = openOffer(resident, state)
    const give = handOver(resident, state, player, subject)
    if (give) options.talk.push(give)
    options.talk.push(talk)
    if (offer && !isCustom(offer)) options.accept.push({ action: 'accept-favor', subject, favor: offer.id, key: 'E', label: acceptance(offer.id, name), name })
    // Reporting back is a choice in the conversation too: both answers are always offered side by side.
    const waiting = pendingReport(resident, state)
    if (waiting) {
      const target = { subject, favor: waiting.favor.id, key: 'E', name }
      options.accept.push({ ...target, action: 'report-sound', label: waiting.report.sound }, { ...target, action: 'report-fault', label: waiting.report.fault })
    }
  }
  return options
}
