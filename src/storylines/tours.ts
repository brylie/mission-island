import { learnerVehicleLayout } from '../worlds/starter/layout/places.ts'
import rescue from '../worlds/starter/storylines/rescue-tour.json' with { type: 'json' }
import farming from '../worlds/starter/storylines/farming-tour.json' with { type: 'json' }
import type { StoryTours } from './model.ts'

// Stable names remain available when a draft road does not yet have a culvert
// or has no samples. Coordinates and lessons are resolved in rescue-tour.ts.
export const rescueNames = {
  watch: 'Fire Watch',
  farm: 'Island Farm',
  depot: 'Harbor Depot',
  trailhead: 'Fire road trailhead',
  culvert: 'Fire road culvert',
  turnoff: 'Cairn turnoff',
  creek: 'Alder Creek',
  hairpin: 'Pine Draw hairpin',
  ridge: 'Cairn ridge',
  junction: 'Ridge junction',
  summit: 'Summit pad',
  base: 'Fire Supplies',
}

type Vehicle = 'pickup' | 'tractor'
export function stopKey(vehicle: Vehicle, name: string) {
  return 'tour:' + vehicle + ':' + name.toLowerCase().replace(/\s+/g, '-')
}

const keys = {
  rescue: Object.values(rescueNames).map((name) => stopKey('pickup', name)),
  farming: learnerVehicleLayout.tractor.stops.map(({ name }) => stopKey('tractor', name)),
}

const penultimate = -2
export function tourError(career: keyof StoryTours, stops: unknown) {
  const expected = keys[career]
  if (!Array.isArray(stops) || stops.length !== expected.length || !expected.every((id) => stops.includes(id))) {
    return 'Visit every ' + career + ' stop exactly once.'
  }
  if (stops.at(-1) !== expected.at(-1)) return 'Keep the return to base last.'
  if (career === 'rescue' && stops.at(penultimate) === stopKey('pickup', rescueNames.watch)) {
    return 'Fire Watch and Fire Supplies have overlapping rings. Put another stop between them.'
  }
}

const headerFields = 3
export function readTour(career: keyof StoryTours, raw: unknown) {
  if (!raw || typeof raw !== 'object' || Object.keys(raw).length !== headerFields || !('version' in raw) || raw.version !== 1
    || !('career' in raw) || raw.career !== career || !('stops' in raw)) throw new Error('Invalid tour file for ' + career)
  const issue = tourError(career, raw.stops)
  if (issue) throw new Error(issue)
  return raw.stops as string[]
}

export const tourFiles = { 'rescue-tour.json': rescue, 'farming-tour.json': farming }
export const installedTours = { rescue: readTour('rescue', rescue), farming: readTour('farming', farming) }

// A missing road omits its stop. Never invent a position or pay for a
// stationary tour with only the parking spot left.
export function orderedStops<T extends { name: string }>(vehicle: Vehicle, stops: readonly T[], order: string[]) {
  const byKey = new Map(stops.map((stop) => [stopKey(vehicle, stop.name), stop]))
  const ordered = order.flatMap((id) => byKey.get(id) ?? [])
  return ordered.length > 1 ? ordered : []
}

export function originalOrder(career: keyof StoryTours, stops: readonly { name: string }[]) {
  const expected = keys[career]
  return expected.length === stops.length && stops.every(({ name }, index) => expected[index] === stopKey(career === 'rescue' ? 'pickup' : 'tractor', name))
}
