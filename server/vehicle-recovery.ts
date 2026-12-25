import { practiceStop, practiceStopRadiusM, practiceStopSpeedMps, type LearnerVehicleId } from '../src/learner-vehicles.ts'
import { closeLoop, closeRoad, depotLane, greenRoad, harborRoad, lerp } from '../src/paved-roads.ts'
import type { Snapshot } from '../src/protocol.ts'
import { onFord } from '../src/road-grading.ts'
import { inFloodedChannel } from '../src/stream-flow.ts'
import { gradedRoads } from '../src/roads.ts'
import type { createCargoPhysics } from '../src/simulation/cargo.ts'
import { coastRadius, groundHeight, waterDepth } from '../src/terrain.ts'
import { cargoSlots, distance, offset, type Pose } from '../src/world.ts'
import { stackedOn } from './crate-seat.ts'
import { stopped, type CrewMember } from './crew.ts'
import { updateHeldItems, updateStowedItems } from './items.ts'
import { updateRiders } from './riders.ts'

type RoadVehicle = 'flatbed' | LearnerVehicleId
const reachM = 14
const roadSpacingM = 1.5
const searchStepM = 2
const directions = 16
const fullTurn = Math.PI + Math.PI
const maxGrade = 0.22
const halfWidthM = 1.5
const halfLengthM = 3
const crewClearanceM = 4
const stopBufferM = 1
const maxSeatDistanceM = 2.5
const retrySeconds = 2

// Sample long paved segments as well as the closely spaced Highwood profiles.
// Face along the road in whichever direction needs the smaller turn.
function* nearbyPoses(origin: Pose) {
  const roads = [harborRoad, depotLane, greenRoad, closeLoop, closeRoad, ...gradedRoads().map(({ profile }) => profile)]
  const candidates: Pose[] = []
  for (const road of roads) {
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1], b = road[i]
      const length = distance(a, b)
      if (!length || distance(origin, a) > reachM + length) continue
      const angle = Math.atan2(b.x - a.x, b.z - a.z)
      const heading = Math.cos(angle - origin.heading) < 0 ? angle + Math.PI : angle
      const steps = Math.ceil(length / roadSpacingM)
      for (let step = 0; step <= steps; step++) {
        const point = lerp(a, b, step / steps)
        if (distance(origin, point) <= reachM) candidates.push({ ...point, heading })
      }
    }
  }
  yield* candidates.sort((a, b) => distance(a, origin) - distance(b, origin))
  // On open grass, right the vehicle in place if possible. Repeated recovery
  // should not provide a way to travel across the island.
  yield origin
  for (let radius = searchStepM; radius <= reachM; radius += searchStepM) {
    for (let i = 0; i < directions; i++) {
      yield { ...offset({ ...origin, heading: fullTurn * i / directions }, 0, radius), heading: origin.heading }
    }
  }
}

function firm(pose: Pose, time: number) {
  const center = groundHeight(pose)
  for (const x of [-halfWidthM, 0, halfWidthM]) {
    for (let z = -halfLengthM; z <= halfLengthM; z += halfWidthM) {
      const point = offset(pose, x, z)
      if (onFord(point) || inFloodedChannel(point, time) || waterDepth(point) > 0 || Math.abs(groundHeight(point) - center) > maxGrade * Math.hypot(x, z)) return false
    }
  }
  return true
}

function findSpot(state: Snapshot, id: RoadVehicle, origin: Pose, clear: (pose: Pose) => boolean) {
  const stop = id === 'flatbed' ? undefined : practiceStop(id, state.practice[id])
  const others = state.players.filter((p) => !(p.seat === 'driver' || p.seat === 'passenger') || (p.vehicle ?? 'flatbed') !== id)
  for (const pose of nearbyPoses(origin)) {
    if (stop && distance(stop, pose) < practiceStopRadiusM + stopBufferM) continue
    if (others.some((p) => distance(p, pose) < crewClearanceM)) continue
    if (firm(pose, state.islandTime) && clear(pose)) return pose
  }
}

export function createVehicleRecovery(state: Snapshot, physics: ReturnType<typeof createCargoPhysics>, checkpoint?: () => void) {
  const last = new Map<RoadVehicle, number>()
  return (member: CrewMember, id: RoadVehicle) => {
    const { player } = member
    const reply = (text: string) => member.notify?.({ type: 'recover-vehicle', text })
    if (!player.connected || player.sleeping || player.seat !== 'driver' || (player.vehicle ?? 'flatbed') !== id) return
    const ride = id === 'flatbed' ? state.truck : state.vehicles[id]
    if (!(distance(player, ride) <= maxSeatDistanceM && coastRadius(ride) <= 1 && Number.isFinite(ride.heading))) return
    const crates = state.items.filter((item) => id === 'flatbed' && item.kind === 'crate' && item.holder === null && !item.delivered)
    const load = [...stackedOn(crates.filter((item) => item.onBed), crates)]
    const space = physics.recoverySpace(id, load)
    if (!(space.speed <= practiceStopSpeedMps && Math.abs(ride.speed) <= practiceStopSpeedMps)) return reply('Brake to a stop first')
    if (space.time - (last.get(id) ?? -Infinity) < retrySeconds) return reply('Let the vehicle settle first')
    if (id === 'flatbed' && state.players.some((p) => p.onBed || p.truckSurface)) return reply('Ask your crew to step off the truck first')
    if (load.length > cargoSlots.length) return reply('Unload extra crates first')
    last.set(id, space.time)
    const pose = findSpot(state, id, ride, space.clear)
    if (!pose) return reply('No safe spot nearby. Clear the area and try again')
    if (id === 'flatbed') {
      state.truck = physics.parkTruck(pose)
      for (const [index, item] of load.entries()) physics.load(item, state.truck, cargoSlots[index])
    }
    else state.vehicles[id] = physics.parkLearner(id, pose)
    member.input = stopped
    updateRiders(state)
    updateHeldItems(state)
    updateStowedItems(state)
    checkpoint?.()
    reply('Back on firm ground')
  }
}
