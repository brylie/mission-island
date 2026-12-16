import type { Snapshot } from '../protocol.ts'
import type { FavorCondition, FavorDefinition, ResidentDefinition, ScheduleTrait, Whereabouts } from '../residents/definition.ts'
import { residentAt, secondsAtIslandHour } from '../residents/schedule.ts'
import { daySeconds, hoursPerDay, weatherAt } from '../weather.ts'
import type { OfferGates } from './model.ts'
import { starterFinished, starterFinishId } from './starter.ts'

export const afterStarter: FavorCondition = {
  label: 'Finish the starter mission.',
  milestone: starterFinishId,
  test: starterFinished,
}

// Commitments editable in the files and protected requirements from the
// objective use the same test. A physical milestone is checked in the world
// itself. The graph and preview can represent it as the favor that earned it.
export function prerequisites(favor: FavorDefinition) {
  const physical = favor.conditions?.flatMap(({ after }) => after ? [after] : []) ?? []
  return [...new Set([...(favor.requires ?? []), ...physical, ...(favor.gates?.all ?? [])])]
}

export function offerGates(favor: FavorDefinition, preview = false) {
  const { gates, requires, minimumTrust } = favor
  if (!gates || (!preview && !minimumTrust && !requires?.length)) return gates
  const all = preview ? prerequisites(favor) : requires ? [...requires, ...gates.all] : gates.all
  return { ...gates, all, trust: Math.max(gates.trust, minimumTrust ?? 0) }
}

const hourPrecision = 9

interface Visit {
  hour: number
  stop: Whereabouts
  trust: number
  kept: (id: string) => boolean
}

export function gateReasons(gates: OfferGates, visit: Visit, title = (id: string) => id) {
  const reasons: string[] = []
  if (visit.hour < gates.from || visit.hour >= gates.until) reasons.push(`Visit between ${gates.from}:00 and ${gates.until}:00`)
  if (gates.stop !== 'any' && visit.stop !== gates.stop) reasons.push('Visit at ' + gates.stop)
  return reasons.concat(progressReasons(gates, visit, title))
}

export function progressReasons(gates: OfferGates, visit: Pick<Visit, 'trust' | 'kept'>, title = (id: string) => id) {
  const reasons: string[] = []
  if (visit.trust < gates.trust) reasons.push('Reach trust ' + gates.trust)
  for (const id of gates.all) if (!visit.kept(id)) reasons.push('Keep ' + title(id))
  if (gates.any.length && !gates.any.some(visit.kept)) reasons.push('Keep one of ' + gates.any.map(title).join(', '))
  return reasons
}

// Reach and indoor checks belong to the interaction dispatcher. These extra
// gates only filter offers. They never hide an active hand-in or a report.
export function allowedVisit(gates: OfferGates, resident: ResidentDefinition, state: Snapshot) {
  const timed = gates.from !== 0 || gates.until !== hoursPerDay
  if (!timed && gates.stop === 'any' && !gates.trust && !gates.all.length && !gates.any.length) return true
  return !gateReasons(gates, {
    hour: timed ? Number(weatherAt(state.islandTime).hour.toFixed(hourPrecision)) : 0,
    stop: gates.stop === 'any' ? 'walking' : residentAt(resident.schedule, state).stop,
    trust: state.residents[resident.id]?.trust ?? 0,
    kept: (id) => Object.values(state.residents).some((record) => record.kept.includes(id)),
  }).length
}

// Sample a settled gate on an ordinary day. The real host can have a different
// walking pace, a detour around the broken gate or an invitation to tea.
export function sampleStop(schedule: ScheduleTrait, hour: number) {
  return residentAt(schedule, {
    islandTime: daySeconds + secondsAtIslandHour(hour),
    gateRepair: { stage: 'mended', mendedAt: 0, pinHolder: null },
  })
}
