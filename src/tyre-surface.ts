import { routeContactHeight } from './route-contact.ts'
import { streamWater } from './assets/recipes/stream-water.ts'
import { waterAt } from './lantern-water.ts'
import { onFord } from './road-grading.ts'
import { roadSurfaceAt } from './road-surface-at.ts'
import { distanceToRoads, distanceToRoute, footpaths } from './routes.ts'
import { fordAtWheel } from './stream-flow.ts'
import { groundHeight } from './terrain.ts'
import { compactTractorSpec } from './assets/geometry/compact-tractor.ts'
import { truckPoint, type TruckPose } from './truck-pose.ts'
import { flatbedGroundDrive } from './vehicles/flatbed.ts'
import { responsePickupDrive, compactTractorDrive } from './vehicles/learner-drives.ts'
import type { Point } from './world.ts'

const pavedRoadReach = 3.3
const minSprayDepth = 0.014
const maxSprayDepth = 0.24
const wetPavementRain = 0.42
const half = 0.5

export type RoadContact = 'road' | 'track' | 'sheet' | 'ford'

// Sample where the wheel lands. A graded earth track can be on a route
// without being tarmac. The stream ribbon is above the island's sea plane.
export function tyreSurface(point: Point, rain: number, clock: number) {
  const ground = groundHeight(point)
  let water = waterAt(point)
  if (onFord(point)) {
    const crossing = fordAtWheel(point, clock)
    if (crossing && crossing.widthM >= streamWater.minimumWidthM
      && crossing.offset <= Math.max(streamWater.drawnWidthM, crossing.widthM) * half) {
      water = Math.max(water, ground + Math.max(streamWater.fordDepthM, crossing.depthM))
    }
  }
  const depth = Math.max(0, water - ground)
  const surface = roadSurfaceAt(point)
  const paved = surface
    ? surface === 'asphalt'
    : distanceToRoads(point) < pavedRoadReach
      || footpaths.some((path) => path.surface === 'pavement' && distanceToRoute(point, path.points) < path.width * half)
  const kind: RoadContact = depth > minSprayDepth
    ? depth < maxSprayDepth || onFord(point) ? 'ford' : 'road'
    : !paved ? 'track' : rain > wetPavementRain ? 'sheet' : 'road'
  return { kind, ground: routeContactHeight(point), water }
}

const wheels = { flatbed: flatbedGroundDrive.wheels, pickup: responsePickupDrive.wheels, tractor: compactTractorDrive.wheels }
export type RoadWheels = keyof typeof wheels
const rank: RoadContact[] = ['road', 'track', 'sheet', 'ford']
export const strongerContact = (a: RoadContact, b: RoadContact) => rank.indexOf(a) >= rank.indexOf(b) ? a : b

// Keep one emitter per side. In particular water under either axle takes
// priority over loose grit, even if the driver brakes mid-crossing.
export function pairContact(model: RoadWheels, truck: TruckPose & { speed: number }, side: number, rain: number, clock: number) {
  const { axles, halfTrack } = wheels[model]
  const frontTrack = model === 'tractor' ? compactTractorSpec.frontTire.halfTrack : halfTrack
  const rear = truckPoint(truck, side * halfTrack, 0, axles[0])
  const front = truckPoint(truck, side * frontTrack, 0, axles[1])
  const tail = tyreSurface(rear, rain, clock)
  const nose = tyreSurface(front, rain, clock)
  const even = nose.kind === tail.kind
  const preferFront = even
    ? (nose.kind === 'ford') === (truck.speed >= 0)
    : strongerContact(tail.kind, nose.kind) === nose.kind
  return preferFront ? { point: front, ...nose } : { point: rear, ...tail }
}
