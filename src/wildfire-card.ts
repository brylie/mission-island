import type { Snapshot, WildfireNotice } from './protocol'
import { fireWatches } from './fire-watch'
import { fireSite, finderReading, wildfireSizes } from './wildfire'

const requiredRays = 2
const noticeDurationMs = 5200

// The mission panel while a wildfire burns. Before anyone finds it, the crew only knows about the smoke.
export function wildfireCard(state: Pick<Snapshot, 'events'>) {
  const fire = state.events.fire
  if (!fire) return
  const size = wildfireSizes[fire.size]
  if (!fire.located) {
    const rays = fireWatches.flatMap(({ id, name }) => fire.bearings?.[id] !== undefined ? [name + ' ' + fire.bearings[id] + '°'] : [])
    return {
      label: 'FIRE WATCH',
      title: 'Smoke reported',
      detail: rays.length ? rays.join(' · ') : 'Look for smoke from Cairn, West Spur, Windstone or Westfell.',
      progress: 'Crossing bearings',
      value: rays.length ? 1 : 0,
      max: requiredRays,
      text: rays.length > 1 ? 'Lines nearly parallel' : rays.length ? 'One bearing' : 'No bearings yet',
      instruction: 'Sight the finders on two ridges. Or use V and mark the ground under the smoke.',
    }
  }
  const reading = finderReading(fire)
  // A growing fire catches new hotspots, so progress counts the ones the crew has put out.
  const caught = fire.hotspots.filter((spot) => spot.caught)
  const value = caught.filter((spot) => spot.heat === 0).length
  return {
    label: 'FIRE WATCH',
    title: `${size.label} · ${fireSite(fire.site).name}`,
    detail: `From Cairn · ${reading.degrees}° (${reading.direction}), about ${reading.metres} m. Pays up to ${size.coins} coins, less as it spreads.`,
    progress: 'Hotspots out',
    value,
    max: caught.length,
    text: `${value} / ${caught.length} hotspots out`,
    instruction: 'Take an extinguisher from any fire station stand and hold left click (or R) near the flames. Press E at a station to refill when it runs dry.',
  }
}

function noticeLabel(notice: WildfireNotice, localId: number) {
  switch (notice.event) {
    case 'smoke': return ['', 'Smoke reported · Climb the Fire Watch or raise your binoculars to find it']
    case 'line': return ['', notice.place + ' · ' + notice.degrees + '° · Cross this line from another ridge']
    case 'obscured': return notice.playerId === localId ? ['', 'High ground in the way · Try another ridge'] : undefined
    case 'located': return ['', `Fire found at ${notice.place} · ${notice.degrees}° (${notice.direction}) from Cairn`]
    case 'bearing': return notice.playerId === localId ? ['', `Fire finder · ${notice.place} · ${notice.degrees}° (${notice.direction}), about ${notice.metres} m`] : undefined
    case 'spread': return ['', `The fire spread at ${notice.place} · ${notice.burning} hotspots burning`]
    case 'out': return [`+${notice.coins} coins`, `${wildfireSizes[notice.size].label} out at ${notice.place} · Crew bank`]
    case 'burned-out': return ['', `The fire at ${notice.place} burned itself out`]
    case 'rained-out': return ['', `Rain put out the fire at ${notice.place}`]
    case 'clear': return notice.playerId === localId ? ['', 'Fire finder · No smoke in sight'] : undefined
  }
}

export function wildfireFeedback(notice: WildfireNotice, localId: number) {
  const label = noticeLabel(notice, localId)
  return label && { key: label[0], label: label[1], until: performance.now() + noticeDurationMs }
}
