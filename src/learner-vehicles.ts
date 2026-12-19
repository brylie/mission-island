import { installedTours, orderedStops, originalOrder } from './storylines/tours.ts'
import type { StoryTours } from './storylines/model.ts'
import { compactTractorColliders, compactTractorSpec } from './assets/geometry/compact-tractor.ts'
import type { CrewSignal } from './rescue-gear.ts'
import { responsePickupColliders, responsePickupSpec } from './assets/geometry/response-pickup.ts'
import { compactTractorDrive, responsePickupDrive } from './vehicles/learner-drives.ts'
import type { Snapshot } from './protocol.ts'
import { distance, localPoint, offset, truckSeatSpeed, type Point, type Pose } from './world.ts'
import { learnerVehicleLayout } from './worlds/starter/layout/places.ts'
import { rescueTourIntro, rescueTourStops, type PracticeStop } from './rescue-tour.ts'

// Juniper Island learner vehicles. The flatbed teaches hauling; these teach the
// first driving of the emergency and farm careers. Each vehicle's practice tour
// visits its stops once each, in order, and pays the driver career XP at each one
// toward Saltwind vehicles. A finished tour waits until the crew starts it again.
export const drivingCareers = {
  rescue: {
    name: 'Emergency driving',
    short: 'emergency',
    vehicle: 'the Fire and Rescue pickup at Fire Supplies',
    qualifies: 'Saltwind ambulance, fire engine and patrol car',
  },
  farming: {
    name: 'Farm machinery',
    short: 'farm machinery',
    vehicle: 'the Island Farm tractor',
    qualifies: 'Saltwind farm tractor',
  },
} as const
export type DrivingCareer = keyof typeof drivingCareers
export type DrivingXp = Partial<Record<DrivingCareer, number>>

// Host notices about practice runs and rescue gear.
export type LearnerNotice =
  | { type: 'crew-signal', signal: CrewSignal, playerId: number, x: number, z: number, place?: string }
  | { type: 'first-aid-check', helperId: number, patientId: number | null }
  // The last stop of a tour carries the tour's summary: its stops, what each driver earned
  // on it, and who qualified during it.
  | { type: 'practice-run', vehicle: LearnerVehicleId, career: DrivingCareer, stop: string, playerId: number, xp: number, qualified: boolean, finished?: PracticeTourSummary }
  | { type: 'practice-tour', event: 'restarted', vehicle: LearnerVehicleId, playerId: number }
  | { type: 'practice-tour', event: 'intro', vehicle: LearnerVehicleId, stops: number }

export interface PracticeTourSummary {
  stops: number
  earned: PracticeTourEarning[]
  qualified: number[]
}
export interface PracticeTourEarning {
  playerId: number
  xp: number
}
// The host's record of the tour in progress, saved beside its stop index. `key` names the
// tour's stops; a save whose key differs was made for another list and starts the tour over.
export interface PracticeTourRecord {
  key: string
  earned: PracticeTourEarning[]
  qualified: number[]
}

export const practiceStopXp = 10
export const careerUnlockXp = 100
// A run ends when the driver pulls up and stops inside the circle.
export const practiceStopRadiusM = 4
export const practiceStopSpeedMps = 0.6

const pickupSeatLateralM = 0.42
const pickupSeatHeightM = 0.95
const pickupSeatForwardM = 0.25
const pickupDoorLateralM = 1.75
const pickupDoorForwardM = 0.3
const pickupRearExitM = -3.4
const pickupLabelHeightM = 2.7
const tractorSeatForwardM = -0.62
const tractorSeatHeightM = 1.06
const tractorExitLateralM = 1.55
const tractorExitForwardM = -0.6
const tractorRearExitM = -2.1
const tractorLabelHeightM = 2.8
const boardingRangeM = 4
const pickupMassKg = 1100
const pickupCentreOfMassM = 0.62
const tractorMassKg = 950
const tractorCentreOfMassM = 0.7
const half = 0.5

const farmStops = orderedStops('tractor', learnerVehicleLayout.tractor.stops, installedTours.farming)

// Both the game and the story editor use this resolver. The default arrays
// are cached, with pickup positions calculated lazily after roads are ready.
export function practiceStops(career: DrivingCareer, tours: StoryTours = installedTours): readonly PracticeStop[] {
  if (career === 'rescue') return rescueTourStops(tours.rescue)
  return tours === installedTours ? farmStops : orderedStops('tractor', learnerVehicleLayout.tractor.stops, tours.farming)
}

export function practiceRoute(career: DrivingCareer, stops: readonly PracticeStop[]) {
  if (originalOrder(career, stops)) return career === 'rescue' ? rescueTourIntro : 'Seabrook Market, the meadow slope and the farm lane'
  if (!stops.length) return 'No route available'
  const first = stops[0].name
  const last = stops.at(-1)!.name
  return career === 'farming' ? stops.map(({ name }) => name).join(' → ') : first + ' to ' + last
}

export const learnerVehicles = {
  pickup: {
    name: responsePickupSpec.name,
    noun: 'pickup',
    career: 'rescue',
    spec: responsePickupSpec,
    drive: responsePickupDrive,
    colliders: responsePickupColliders,
    mass: pickupMassKg,
    centreOfMass: pickupCentreOfMassM,
    seats: {
      driver: { x: -pickupSeatLateralM, y: pickupSeatHeightM, z: pickupSeatForwardM },
      passenger: { x: pickupSeatLateralM, y: pickupSeatHeightM, z: pickupSeatForwardM },
    },
    exits: [
      { x: -pickupDoorLateralM, z: pickupDoorForwardM },
      { x: pickupDoorLateralM, z: pickupDoorForwardM },
      { x: 0, z: pickupRearExitM },
    ],
    labelHeight: pickupLabelHeightM,
    ...learnerVehicleLayout.pickup,
    get stops() { return practiceStops('rescue') },
    tour: { name: 'Rescue tour', get route() { return practiceRoute('rescue', practiceStops('rescue')) } },
  },
  tractor: {
    name: compactTractorSpec.name,
    noun: 'tractor',
    career: 'farming',
    spec: compactTractorSpec,
    drive: compactTractorDrive,
    colliders: compactTractorColliders,
    mass: tractorMassKg,
    centreOfMass: tractorCentreOfMassM,
    // One operator seat; the tractor carries no passenger.
    seats: { driver: { x: 0, y: tractorSeatHeightM, z: tractorSeatForwardM } },
    exits: [
      { x: -tractorExitLateralM, z: tractorExitForwardM },
      { x: tractorExitLateralM, z: tractorExitForwardM },
      { x: 0, z: tractorRearExitM },
    ],
    labelHeight: tractorLabelHeightM,
    ...learnerVehicleLayout.tractor,
    stops: farmStops,
    tour: { name: 'Farm tour', get route() { return practiceRoute('farming', farmStops) } },
  },
} as const

export type LearnerVehicleId = keyof typeof learnerVehicles
export const learnerVehicleIds = Object.keys(learnerVehicles) as LearnerVehicleId[]
// The tour index is shared. Only the driver at this stop receives credit.
export function practiceLesson(id: LearnerVehicleId) {
  const { career: track } = learnerVehicles[id]
  return {
    credit: { track, amount: practiceStopXp },
    qualification: { track, threshold: careerUnlockXp },
  }
}

type LearnerSeat = 'driver' | 'passenger'

export function seatOffset(id: LearnerVehicleId, seat: LearnerSeat) {
  const seats: Partial<Record<LearnerSeat, { x: number, y: number, z: number }>> = learnerVehicles[id].seats
  return seats[seat]
}

const truckBoardReachM = 4.5
const centreToleranceM = 0.1

// A straight approach from the front or rear favours the wheel. The host
// recomputes both the vehicle and its free seat when the request arrives.
export function roadSeat(state: Snapshot, player: Point) {
  function available(vehicle?: LearnerVehicleId) {
    const ride = vehicle ? state.vehicles[vehicle] : state.truck
    const right = localPoint(ride, player).x > centreToleranceM
    const order: LearnerSeat[] = right ? ['passenger', 'driver'] : ['driver', 'passenger']
    const seat = order.find((name) => (!vehicle || seatOffset(vehicle, name))
      && !state.players.some((entry) => entry.vehicle === vehicle && entry.seat === name))
    if (seat) return { vehicle, seat }
  }

  let nearest = Math.abs(state.truck.speed) <= truckSeatSpeed && distance(player, state.truck) < truckBoardReachM
    ? available()
    : undefined
  let range = nearest ? distance(player, state.truck) : Infinity
  for (const id of learnerVehicleIds) {
    const ride = state.vehicles[id]
    if (!besideStoppedLearner(ride, player) || distance(ride, player) >= range) continue
    const open = available(id)
    if (!open) continue
    nearest = open
    range = distance(ride, player)
  }
  return nearest
}

// Whether a crewmate on foot is in reach of a stopped learner vehicle.
export function besideStoppedLearner(vehicle: Point & { speed: number }, player: Point) {
  return distance(vehicle, player) < boardingRangeM && Math.abs(vehicle.speed) <= practiceStopSpeedMps
}

// How a crewmate starts a finished tour again, for prompts and the mission card.
export function practiceTourRestartHint(id: LearnerVehicleId) {
  return `At the ${learnerVehicles[id].noun}’s driver’s door, press E to start the tour again, or aim at its cab`
}

// Within this of the driver's door, E with nothing aimed starts a finished tour again.
const driverDoorReachM = 1.3

export function atDriverDoor(id: LearnerVehicleId, vehicle: Pose, player: Point) {
  const [door] = learnerVehicles[id].exits
  return distance(offset(vehicle, door.x, door.z), player) < driverDoorReachM
}

// A stopped learner vehicle in reach whose tour is finished, so its card can say how to go again.
export function finishedTourBeside(state: { vehicles: Record<LearnerVehicleId, Point & { speed: number }>, practice: Record<LearnerVehicleId, number> }, player: Point) {
  return learnerVehicleIds.find((id) => practiceTourFinished(id, state.practice[id]) && besideStoppedLearner(state.vehicles[id], player))
}

const nearMissRadii = 2

// Where a learner vehicle stands against its current stop, for prompts.
export function practiceStatus(vehicle: Point & { speed: number }, stop: Point) {
  const away = distance(vehicle, stop)
  if (away <= practiceStopRadiusM) return Math.abs(vehicle.speed) <= practiceStopSpeedMps ? 'stopped' : 'rolling'
  return away <= practiceStopRadiusM * nearMissRadii ? 'close' : 'away'
}

// The stop a vehicle's tour is heading for, or nothing once the tour is finished.
export function practiceStop(id: LearnerVehicleId, index: number): PracticeStop | undefined {
  const stops: readonly PracticeStop[] = learnerVehicles[id].stops
  return stops[index]
}

export function practiceTourFinished(id: LearnerVehicleId, index: number) {
  return index >= learnerVehicles[id].stops.length
}

// Names a tour by its stops, so a save made for another list of stops is recognised.
export function practiceTourKey(id: LearnerVehicleId) {
  const stops: readonly PracticeStop[] = learnerVehicles[id].stops
  return stops.map(({ name }) => name).join(' / ')
}

export function freshPracticeTour(id: LearnerVehicleId): PracticeTourRecord {
  return { key: practiceTourKey(id), earned: [], qualified: [] }
}

// Where a saved tour resumes. A save for the same stops keeps its place, and an index past
// the last stop reads as finished. A save with no key, or one for another list of stops,
// such as a save from before the tour, starts the tour over.
export function savedPracticeTour(id: LearnerVehicleId, index: number | undefined, record: PracticeTourRecord | undefined) {
  if (!record || record.key !== practiceTourKey(id) || index === undefined) return { index: 0, record: freshPracticeTour(id) }
  return { index: Math.min(index, learnerVehicles[id].stops.length), record }
}

// A tour that has not paid its first stop yet.
export function practiceTourUnstarted(index: number, record: PracticeTourRecord) {
  return index === 0 && record.earned.length === 0
}

function careerXp(xp: DrivingXp | undefined, career: DrivingCareer) {
  return xp?.[career] ?? 0
}

const careers = Object.keys(drivingCareers) as DrivingCareer[]

// One sentence per career for the crew guide.
export function careerProgressText(xp: DrivingXp | undefined) {
  return careers.map((career) => {
    const { name, qualifies, vehicle } = drivingCareers[career]
    return careerQualified(xp, career)
      ? `${name}: qualified for the ${qualifies} once their Saltwind driving jobs open.`
      : `${name}: ${careerXp(xp, career)} of ${careerUnlockXp} XP toward the ${qualifies}. Each practice stop in ${vehicle} earns ${practiceStopXp} XP.`
  }).join(' ')
}

// Short wallet entries, such as "20 emergency XP".
export function careerXpLabels(xp: DrivingXp | undefined) {
  return careers.flatMap((career) => careerXp(xp, career) ? [`${careerXp(xp, career)} ${drivingCareers[career].short} XP`] : [])
}

function careerQualified(xp: DrivingXp | undefined, career: DrivingCareer) {
  return careerXp(xp, career) >= careerUnlockXp
}

// Walking crew treat each learner vehicle as a solid box around its body, in
// the same form as the gate and ferry solids.
export function learnerSolids(vehicles: Record<LearnerVehicleId, Pose & { y: number }>) {
  return learnerVehicleIds.map((id) => {
    const { width, length, height, centerZ } = learnerVehicles[id].spec
    const pose = vehicles[id]
    const { x, z } = offset(pose, 0, centerZ)
    const halfWidth = width * half, halfDepth = length * half
    return { x, z, halfWidth, halfDepth, floor: pose.y, top: pose.y + height, bound: Math.hypot(halfWidth, halfDepth), cos: Math.cos(pose.heading), sin: Math.sin(pose.heading), heading: pose.heading }
  })
}
