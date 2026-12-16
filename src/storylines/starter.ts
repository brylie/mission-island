import { crateCredit } from '../ore-contracts.ts'
import type { Mission } from '../protocol.ts'

// The keys and next states are saved mission values. The last step opens
// the board, the ferry project and the residents' depot work together.
export const starterShift = {
  delivery: { driverXp: crateCredit, next: 'fire', title: 'Harbor delivery' },
  fire: { next: 'complete', title: 'Lookout fire' },
} as const satisfies Record<Exclude<Mission, 'complete'>, { next: Mission, title: string, driverXp?: typeof crateCredit }>

export const starterFinishId = 'starter:' + starterShift.delivery.next

export function starterFinished({ mission }: { mission: Mission }) {
  return mission === starterShift.fire.next
}
