import type { ScheduleTrait, Whereabouts } from '../residents/definition.ts'
import { hoursPerDay } from '../weather.ts'
import { nativeResidents } from '../worlds/starter/residents/native.ts'
import { sampleStop } from './gates.ts'
import type { StoryDiagnostic, StoryRemark } from './model.ts'

const minutesPerHour = 60
const sampled = new WeakMap<ScheduleTrait, Map<number, Set<Whereabouts>>>()

// Remark windows use whole hours. Keep the outdoor places reached at any
// minute in each hour, so typing in the editor never resamples a route.
function outdoorStops(schedule: ScheduleTrait, hour: number) {
  const hours = sampled.get(schedule) ?? new Map<number, Set<Whereabouts>>()
  const cached = hours.get(hour)
  if (cached) return cached
  const stops = new Set<Whereabouts>()
  for (let minute = 0; minute < minutesPerHour; minute++) {
    const spot = sampleStop(schedule, hour + minute / minutesPerHour)
    if (!spot.indoors) stops.add(spot.stop)
  }
  hours.set(hour, stops)
  sampled.set(schedule, hours)
  return stops
}

function overlaps(schedule: ScheduleTrait, line: StoryRemark) {
  const [from, until] = line.hours ?? [0, hoursPerDay]
  for (let hour = 0; hour < hoursPerDay; hour++) {
    if (from < until ? hour < from || hour >= until : hour < from && hour >= until) continue
    const stops = outdoorStops(schedule, hour)
    if (line.stop ? line.stop.some((stop) => stops.has(stop)) : stops.size) return true
  }
  return false
}

// Advice stays separate from validation. A detour or an invitation to tea
// can change the ordinary route, and authors may be planning a new event.
export function remarkAdvisories(line: StoryRemark): StoryDiagnostic[] {
  const warning = (message: string): StoryDiagnostic[] => [{
    severity: 'warning',
    path: 'remarks.' + line.id,
    id: line.id,
    message,
  }]
  let speakers = nativeResidents.filter(({ id }) => line.resident === 'island' || line.resident === id)
  if (line.standing && !line.standing.includes('steady')) {
    speakers = speakers.filter(({ favors }) => favors.some((favor) => favor.report))
    if (!speakers.length) return warning('This speaker has no work to report on. Include steady standing so the line can play.')
  }
  if (!line.hours && !line.stop) return []
  if (!speakers.some(({ schedule }) => overlaps(schedule, line))) {
    return warning('No speaker matches these hours and places on a normal day outdoors. Try a wider window.')
  }
  return []
}
