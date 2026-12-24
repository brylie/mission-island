import { wildfireSizes, type FireSiteId, type WildfireSize } from './wildfire.ts'
import { starterFireSites } from './worlds/starter/layout/fire-sites.ts'
import { isOddJobId, oddJobs, type OddJobId } from './odd-jobs.ts'
import { playtestPlaces } from './playtest-places.ts'

// Island events a live playtest can start on demand, so a tester can play through one without waiting
// for the host's schedule. A choice left out is drawn the way the schedule would draw it.
export const fireIntensities = {
  mild: 'Mild: quick to put out',
  fierce: 'Fierce: slow to put out',
} as const
export type FireIntensity = keyof typeof fireIntensities

export interface WildfireChoice {
  size?: WildfireSize
  site?: FireSiteId
  intensity?: FireIntensity
  // Skip the search: the fire starts already found, with its ring and map pin showing.
  located?: boolean
}

export type PlaytestEvent =
  | { type: 'wildfire' } & WildfireChoice
  | { type: 'end-wildfire' }
  // Starts a chosen odd job or callout.
  | { type: 'odd-job', id: OddJobId }
  // Sends the crewmate who asked to a named place.
  | { type: 'go-to', place: string }

export const fireSizeChoices = Object.entries(wildfireSizes).map(([id, { label }]) => ({ id: id as WildfireSize, label }))
export const fireSiteChoices = starterFireSites.map(({ id, name }) => ({ id, label: name }))
export const placeChoices = playtestPlaces.map(({ id, label }) => ({ id, label }))
export const oddJobChoices = oddJobs.map(({ id, title, posted }) => ({ id, label: posted === 'callout' ? `Callout: ${title}` : title }))
export const fireIntensityChoices = Object.entries(fireIntensities).map(([id, label]) => ({ id: id as FireIntensity, label }))

function pick<T extends string>(params: URLSearchParams, key: string, choices: readonly { id: T }[]): T | undefined | false {
  const value = params.get(key)
  if (value === null || value === '') return undefined
  return choices.find((choice) => choice.id === value)?.id ?? false
}

export function playtestEventQuery(event: PlaytestEvent) {
  const params = new URLSearchParams({ type: event.type })
  if (event.type === 'go-to') params.set('place', event.place)
  if (event.type === 'odd-job') params.set('id', event.id)
  if (event.type !== 'wildfire') return params
  for (const key of ['size', 'site', 'intensity'] as const) if (event[key]) params.set(key, event[key])
  if (event.located) params.set('located', '1')
  return params
}

// Reads an event from a request's query. Unknown types and choices are refused rather than drawn.
export function readPlaytestEvent(params: URLSearchParams): PlaytestEvent | undefined {
  const type = params.get('type')
  if (type === 'end-wildfire') return { type }
  if (type === 'odd-job') {
    const id = params.get('id')
    return isOddJobId(id) ? { type, id } : undefined
  }
  if (type === 'go-to') {
    const place = pick(params, 'place', placeChoices)
    return place ? { type, place } : undefined
  }
  if (type !== 'wildfire') return
  const size = pick(params, 'size', fireSizeChoices)
  const site = pick(params, 'site', fireSiteChoices)
  const intensity = pick(params, 'intensity', fireIntensityChoices)
  const located = params.get('located')
  if (size === false || site === false || intensity === false || (located !== null && located !== '1')) return
  return { type, ...(size && { size }), ...(site && { site }), ...(intensity && { intensity }), ...(located && { located: true }) }
}
