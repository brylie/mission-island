import { freightTurn } from './worlds/starter/layout/sites.ts'
import { toFarm } from './farm-route.ts'
import { jobs } from './jobs.ts'
import type { Snapshot } from './protocol.ts'
import { beachTrail, depotLane, harborRoad } from './routes.ts'
import { groundHeight } from './terrain.ts'
import { routeUntil, waypointsAlongPath } from './wayfinding.ts'
import { distance, harbor, town, type Point } from './world.ts'

const deliveryOrbHeight = 0.85
const deliveryOrbSpacing = 5
const deliveryEndGap = 2.5

// From the depot, deliveries follow the depot lane east to the fork, then Harbor Depot road to Seabrook.
const trunk = [{ x: harbor.x, z: depotLane[0].z }, ...depotLane.slice(1), ...harborRoad.filter(({ z }) => z > depotLane[0].z)]
const branch = routeUntil(trunk, beachTrail.points[0])
const farmDrop = jobs['farm-supplies'].drop
const beachDrop = jobs['beach-gear'].drop
const fromFarm = routeUntil(toFarm, farmDrop).reverse()
const freightRoad = [...routeUntil(trunk, freightTurn), ...routeUntil(fromFarm, freightTurn).reverse()]

export const deliveryWaypoints = {
  'delivery': deliveryLights(routeUntil(trunk, town)),
  'farm-supplies': deliveryLights(freightRoad),
  'beach-gear': deliveryLights([...branch, ...routeUntil(beachTrail.points, beachDrop)]),
}

export function deliveryLights(path: readonly Point[]) {
  const surface = path.map((point) => ({ ...point, y: groundHeight(point) + deliveryOrbHeight }))
  const points = waypointsAlongPath(surface, deliveryOrbSpacing)
  const end = surface.at(-1)
  const last = points.at(-1)
  if (end && last && distance(end, last) > deliveryEndGap) points.push(end)
  return points
}

export function loadedDeliveryRoute(state?: Pick<Snapshot, 'items' | 'mission' | 'jobs'>) {
  if (!state?.items.some((item) => item.kind === 'crate' && item.onBed && !item.delivered)) return
  if (state.mission === 'delivery') return 'delivery'
  const id = state.jobs.active?.id
  if (id === 'farm-supplies' || id === 'beach-gear') return id
}
