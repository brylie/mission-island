import type { ResidentDefinition } from '../residents/definition.ts'
import { breakPromise, initialResidents, keepFavor } from '../residents/trust.ts'
import { offerGates, prerequisites, progressReasons } from './gates.ts'

// Physical work can be done in the world. Check the dependencies and
// trust that can be earned in a fresh crew. Run the actual host ledger,
// including a false report and amends for validation. For the graph, trace
// all possible credits before a given threshold on the honest route.
export function tracePromises(residents: readonly ResidentDefinition[], before?: { resident: string, trust: number }) {
  const state = { residents: initialResidents(residents), crewCoins: 0, islandTime: 0 }
  const left = new Set(residents.flatMap((resident) => resident.favors.map((favor) => ({ resident, favor }))))
  const kept = (id: string) => Object.values(state.residents).some((record) => record.kept.includes(id))
  const credits: string[] = []
  let previous: number
  do {
    previous = left.size
    for (const entry of left) {
      const { resident, favor } = entry
      const record = state.residents[resident.id]
      const gates = offerGates(favor, true)
      // A favor behind this same trust threshold cannot earn the credit to reach it.
      if (before && resident.id === before.resident && gates && gates.trust >= before.trust) continue
      if (gates ? progressReasons(gates, { trust: record.trust, kept }).length : !prerequisites(favor).every(kept)) continue
      if (favor.report && !before) {
        record.active = favor.id
        breakPromise(state, resident, favor)
      }
      const receipt = keepFavor(state, resident, favor)
      if (before?.resident === resident.id && receipt?.trust) credits.push(favor.id)
      left.delete(entry)
    }
  } while (left.size < previous)
  return { credits, unreachable: [...left].map(({ favor }) => favor.id) }
}
