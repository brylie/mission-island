import { fireSite, type FireSiteId, type IslandEvents } from '../wildfire'
import { starterFireSites } from '../worlds/starter/layout/fire-sites'
import { dawnHour, daySeconds, hoursPerDay } from '../weather'
import { regrowth } from '../fire-ground'
import { createBurnScar } from '../wildfire-view'
import type { MeshFactory } from '../island-meshes'
import type { Values } from './subject'
import { distance } from '../world'

const repeatDay = 3
const second = 2

function studyFire(site: FireSiteId, dawns: number, { revisit, refuge }: Values) {
  const events: IslandEvents = { fire: null, firesOut: 0, nextFireAt: null, seed: 1 }
  if (revisit === 'quiet') return events
  const burned = fireSite(site).hotspots.map((_, i) => i)
  const again = revisit === 'again' && dawns >= repeatDay
  const endedAt = again ? repeatDay * daySeconds : 0
  if (again) events.earlier = [{ id: 1, size: 'blaze', site, outcome: 'rained-out', endedAt: 0, burned: burned.slice(1) }]
  events.firesOut = again ? second : 1
  const spot = again || revisit === 'spot'
  events.lastFire = { id: events.firesOut, size: spot ? 'spot' : 'blaze', site, outcome: 'rained-out', endedAt, burned: spot ? [0] : burned }
  if (refuge !== 'none' && dawns * daySeconds > endedAt) events.lastFire.refuge = { side: refuge === 'gold' ? 0 : 1, at: endedAt + daySeconds, by: 0 }
  return events
}

export function previewReturn(m: MeshFactory) {
  const ash = createBurnScar(m)
  return (settings: Values) => {
    const focus = { x: Number(settings.x), z: Number(settings.z) }
    const nearest = starterFireSites.reduce((best, site) => distance(site, focus) < distance(best, focus) ? site : best)
    const dawns = Number(settings.dawns)
    const events = studyFire(nearest.id, dawns, settings)
    const sinceDawn = (Number(settings.hour) + hoursPerDay - dawnHour) % hoursPerDay
    const seconds = daySeconds * (dawns + sinceDawn / hoursPerDay)
    ash(events, seconds)
    const stages = new Set(regrowth(events, seconds).map((p) => p.stage))
    return { events, seconds, label: nearest.name + ' · ' + (stages.size ? [...stages].join(' and ') : 'undisturbed') }
  }
}
