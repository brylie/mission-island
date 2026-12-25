import { front, fenceZ, gateMendedStage, gateway } from '../../../gate-layout.ts'
import type { Leg, ScheduleTrait } from '../../../residents/definition.ts'
import { benchPath } from '../../../routes.ts'
import { mendingBench, wrenCottage } from '../../../world.ts'
import { wrenLawnWalk } from '../layout/routes.ts'
import { starterHouseholdHours } from '../layout/sites.ts'

// Wren's day: home in the garden, the mending bench by the ferry freight yard from 07:00 to 17:00.
const gardenStandingDepth = 1.6
const doorClearance = 0.35
const laneClearance = 3
const benchStandingOffset = 1.3
const westPathOffset = 4.6
const shiftStartHour = 7
const shiftEndHour = 17
const walkingPace = 30
const half = 0.5

const home = { x: gateway.x, z: fenceZ + gardenStandingDepth }
const frontDoor = { x: gateway.x, z: front - doorClearance }
const backDoor = { x: gateway.x, z: wrenCottage.z + wrenCottage.d * half + doorClearance }
const lane = { x: gateway.x, z: fenceZ - laneClearance }
const work = { x: mendingBench.x - benchStandingOffset, z: mendingBench.z }
// West along the Bench path, then round the north end of the bench. No road to cross.
const toBench: Leg[] = [...benchPath.points.filter(({ x }) => x < gateway.x).map((point) => ({ point })), { point: work }]
// The long way round: out the back door, down the outside of the fence and onto the Bench path.
const westPath = gateway.x - westPathOffset
const backCorner = { x: westPath, z: backDoor.z }
const backExit = { x: westPath, z: lane.z }
const detour: Leg[] = [
  { point: home },
  { point: frontDoor },
  { point: backDoor, indoors: true },
  { point: backCorner },
  { point: backExit },
  ...toBench,
]
// The worn route from the back door to the path, shown as stepping stones until the gate is mended.
export const backPath = [backDoor, backCorner, backExit]
const shortcut: Leg[] = [{ point: home }, { point: gateway }, { point: lane }, ...toBench]

// A dry evening's visit starts through the house, whatever state the gate is in.
export const teaDrive: Leg[] = [
  { point: home },
  { point: frontDoor },
  { point: backDoor, indoors: true },
  ...wrenLawnWalk.map((point) => ({ point })),
]

export const wrenSchedule: ScheduleTrait = {
  gardenPath: teaDrive,
  home: { ...home, heading: Math.PI, name: 'lilac-roofed cottage on Sandpiper Close' },
  work: { ...work, heading: Math.PI * half, name: 'the mending bench by the ferry yard' },
  household: { building: wrenCottage, ...starterHouseholdHours.wren },
  departs: shiftStartHour,
  returns: shiftEndHour,
  pace: walkingPace,
  // Once the mended gate has settled overnight, Wren takes the shortcut through it, unless the leaf has swollen shut.
  route: (state) => gateMendedStage(state) === 'settled' && state.gateRepair.swelling !== 'swollen' ? shortcut : detour,
}
