import { createWayfindingOrbs } from './assets/wayfinding-orbs'
import { farmTrail, firstFarmLight } from './farm-route'
import type { Waypoint } from './wayfinding'
import type { Point } from './world'
import { deliveryLights, deliveryWaypoints, loadedDeliveryRoute } from './delivery-wayfinding'
import type { MeshFactory } from './island-meshes'
import type { Snapshot } from './protocol'

const orbDiameter = 0.38
const footDiameter = 0.22
const ahead = 5

// Show the carrier just the next stretch. Their partner can still follow
// an unrelated freight job. Reuse the same small pool on every trip.
function createFarmLights(meshes: MeshFactory) {
  const orbs = createWayfindingOrbs(meshes, 'Market basket and barrow', '#ffda69', footDiameter)
  const paths = new Map<Point[], Waypoint[]>()
  let prior: Waypoint[] | undefined, first = -1
  return (state: Snapshot | undefined, id: number) => {
    const route = state && farmTrail(state, id)
    const player = route && state?.players.find((p) => p.id === id)
    orbs.setEnabled(Boolean(player))
    if (!player || !route) return false
    let points = paths.get(route)
    if (!points) {
      points = deliveryLights(route)
      paths.set(route, points)
    }
    const start = firstFarmLight(points, player)
    if (points !== prior || start !== first) {
      orbs.setPath(points.slice(start, start + ahead))
      prior = points
      first = start
    }
    return true
  }
}

export function createDeliveryWayfindingView(meshes: MeshFactory) {
  const farm = createFarmLights(meshes)
  const routes = Object.entries(deliveryWaypoints).map(([id, points]) => {
    const orbs = createWayfindingOrbs(meshes, 'Delivery route ' + id, '#ffc66d', orbDiameter)
    orbs.setPath(points)
    orbs.setEnabled(false)
    return { id, orbs }
  })
  return (state: Snapshot | undefined, id: number) => {
    const active = farm(state, id) ? undefined : loadedDeliveryRoute(state)
    for (const { id, orbs } of routes) orbs.setEnabled(id === active)
  }
}
