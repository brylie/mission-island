import { clockTime, hoursPerDay } from '../weather.ts'

// Arrival windows gate invitations only. Once accepted, an outing has no timer.
export interface EpisodeWindow { from: number, until: number, dawns: number }
export interface Visit { hour: number, dawns: number, busy: boolean }

export function validWindow({ from, until, dawns }: EpisodeWindow) {
  return [from, until, dawns].every(Number.isSafeInteger) && from >= 0 && from < until && until <= hoursPerDay && dawns >= 0
}

export function windowHours({ from, until }: EpisodeWindow) {
  return clockTime(from) + '–' + clockTime(until)
}

export function availability(window: EpisodeWindow, visit: Visit) {
  const remaining = window.dawns - visit.dawns
  if (remaining > 0) return { blocked: 'wait', reason: remaining + (remaining === 1 ? ' more dawn' : ' more dawns') + ' · ' + windowHours(window) }
  if (visit.hour < window.from || visit.hour >= window.until) return { blocked: 'wait', reason: 'Return at ' + windowHours(window) }
  if (visit.busy) return { blocked: 'busy', reason: 'Another outing is active.' }
  return { reason: '' }
}
