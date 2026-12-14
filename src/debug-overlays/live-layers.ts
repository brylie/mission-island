import { animalOverlay, sightlineOverlay, wildfireOverlay } from '../assets/recipes/debug-overlays.ts'
import { fireWatches } from '../fire-watch.ts'
import { windAt } from '../island-wind.ts'
import { juniperCenter } from '../juniper-habitat.ts'
import { mixHex } from './registry.ts'
import { seesPlume } from '../watch-bearings.ts'
import { fireCentre, spreadCandidates } from '../wildfire.ts'
import type { Point } from '../world.ts'
import { starterFireSites } from '../worlds/starter/layout/fire-sites.ts'
import type { OverlayContext, OverlayLayer, OverlayPrimitive } from './registry.ts'
import { ring } from './world-layers.ts'

const arrowHeadShare = 0.25
const arrowHeadSpread = 0.5

function arrow(from: Point, heading: number, length: number, color: string): OverlayPrimitive[] {
  const tip = { x: from.x + Math.sin(heading) * length, z: from.z + Math.cos(heading) * length }
  const head = (side: number) => ({ x: tip.x - Math.sin(heading + side * arrowHeadSpread) * length * arrowHeadShare, z: tip.z - Math.cos(heading + side * arrowHeadSpread) * length * arrowHeadShare })
  return [{ kind: 'line', points: [from, tip], color }, { kind: 'line', points: [head(-1), tip, head(1)], color }]
}

// Hotspot heat, the wind from windAt, and the hotspot the wind favours next.
// Without a fire, each site gets a ring and the current wind so a Workbench view can preview spread direction.
export const wildfireLayer: OverlayLayer = {
  id: 'wildfire',
  label: 'Wildfire state',
  description: 'Unburnt hotspots orange, burning ones orange to red by heat, burnt-out ones grey, the wind vector, and the unburnt hotspot the wind favours next (violet).',
  live: true,
  create: () => ({ islandTime, state }: OverlayContext) => {
    const wind = windAt(islandTime)
    const fire = state?.events.fire
    if (!fire) {
      return starterFireSites.flatMap((site) => [
        { kind: 'line', points: ring(site, wildfireOverlay.siteRingM), color: wildfireOverlay.cold, closed: true } satisfies OverlayPrimitive,
        ...arrow(site, wind.heading, wildfireOverlay.windArrowM * wind.strength, wildfireOverlay.wind),
      ])
    }
    const candidates = spreadCandidates(fire, wind)
    const next = candidates.reduce<typeof candidates[number] | undefined>((best, candidate) => !best || candidate.score > best.score ? candidate : best, undefined)
    return [
      ...fire.hotspots.map((spot): OverlayPrimitive => ({ kind: 'ring', x: spot.x, z: spot.z, radius: wildfireOverlay.hotspotRadiusM, color: !spot.caught ? wildfireOverlay.cold : spot.heat > 0 ? mixHex(wildfireOverlay.cold, wildfireOverlay.hot, spot.heat) : wildfireOverlay.burnt })),
      ...(next ? [{ kind: 'ring', x: next.spot.x, z: next.spot.z, radius: wildfireOverlay.nextRingM, color: wildfireOverlay.next } satisfies OverlayPrimitive] : []),
      ...arrow(fireCentre(fire), wind.heading, wildfireOverlay.windArrowM * wind.strength, wildfireOverlay.wind),
    ]
  },
}

export { seesPlume as fireWatchSees } from '../watch-bearings.ts'

export const sightlineLayer: OverlayLayer = {
  id: 'sightlines',
  label: 'Fire Watch sightlines (design preview)',
  description: 'Sight a smoke column from each ridge. Green lines clear the terrain and red lines meet higher ground.',
  live: false,
  create: () => () => fireWatches.flatMap((tower) => starterFireSites.map((site): OverlayPrimitive => ({
    kind: 'line',
    points: [tower, site],
    color: seesPlume(site, tower) ? sightlineOverlay.seen : sightlineOverlay.hidden,
  }))),
}

// Hares and foxes in Juniper Hollow, coloured by intent, with a fading trail of recent positions.
export const animalLayer: OverlayLayer = {
  id: 'animals',
  label: 'Animal intents and paths',
  description: 'Juniper hares and foxes coloured by behaviour, with their heading and recent path.',
  live: true,
  create() {
    const trails = new Map<string, Point[]>()
    return ({ state }: OverlayContext) => {
      if (!state?.juniper) return []
      const animals = [...state.juniper.hares.map((a, i) => ({ ...a, id: `hare-${i}` })), ...state.juniper.foxes.map((a, i) => ({ ...a, id: `fox-${i}` }))]
      return animals.flatMap((animal): OverlayPrimitive[] => {
        const at = { x: juniperCenter.x + animal.x, z: juniperCenter.z + animal.z }
        const trail = trails.get(animal.id) ?? []
        const last = trail.at(-1)
        if (!last || Math.hypot(last.x - at.x, last.z - at.z) > animalOverlay.trailStepM) trail.push(at)
        if (trail.length > animalOverlay.trailLength) trail.shift()
        trails.set(animal.id, trail)
        const color = (animalOverlay.colors as Record<string, string>)[animal.behavior] ?? animalOverlay.fallback
        return [
          { kind: 'ring', x: at.x, z: at.z, radius: animalOverlay.markerM, color },
          ...arrow(at, animal.heading, animalOverlay.headingM, color),
          ...(trail.length > 1 ? [{ kind: 'line', points: [...trail], color } satisfies OverlayPrimitive] : []),
        ]
      })
    }
  },
}
