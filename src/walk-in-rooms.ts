import { teaRoomPlan } from './assets/geometry/tea-room.ts'
import { roofCut } from './roof-cut.ts'
import { buildings, distance, type Point } from './world.ts'
import type { StarterBuilding } from './worlds/starter/layout/places.ts'

const half = 0.5
const rightAngle = Math.PI * half
// Seats at the mill and on the lawn number up from zero. Rooms start well clear.
const firstSeat = 100
const seatsPerRoom = 20
// Anything lower than this stays under the follow camera.
const tallFitting = 1.5

export interface RoomPlan {
  wall: number
  storey: number
  headroom: number
  floor: number
  openings: readonly { x: number, w: number, sill: number, head: number }[]
  fittings: readonly { id: string, x: number, z: number, w: number, d: number, h: number }[]
  seats: readonly { x: number, z: number, turn: number, table: number }[]
  chair: { w: number, d: number, h: number }
}

type Front = NonNullable<StarterBuilding['frontage']>

interface Slab { x: number, z: number, w: number, d: number, from: number, to: number }

// Each room keeps its own block of seat numbers when another one opens.
const seatBlocks: Partial<Record<Front, number>> = { tea: 0 }
const plans: Partial<Record<Front, RoomPlan>> = { tea: teaRoomPlan }

export function roomPlan({ frontage }: StarterBuilding) {
  return frontage && plans[frontage]
}

// The wall list in the building's own space, origin at the middle of the floor.
// Drawing, walking, cargo and the camera all read it, so none can disagree.
export function roomWalls({ w, d }: Pick<StarterBuilding, 'w' | 'd'>, { wall, storey, openings }: RoomPlan): Slab[] {
  const side = (w - wall) * half, end = (d - wall) * half
  const slab = (x: number, z: number, width: number, depth: number, from = 0, to = storey) => ({ x, z, w: width, d: depth, from, to })
  const walls = [slab(0, end, w, wall), ...[-1, 1].map((sign) => slab(sign * side, 0, wall, d - wall - wall))]
  let left = -w * half
  for (const { x, w: width, sill, head } of openings) {
    const start = x - width * half
    walls.push(slab((left + start) * half, -end, start - left, wall))
    if (sill > 0) walls.push(slab(x, -end, width, wall, 0, sill))
    walls.push(slab(x, -end, width, wall, head))
    left = start + width
  }
  walls.push(slab((left + w * half) * half, -end, w * half - left, wall))
  return walls
}

function fitOut(building: StarterBuilding, plan: RoomPlan) {
  // Public fronts face one side of High Street or the other.
  const facing = Math.cos(building.heading ?? 0) < 0 ? -1 : 1
  const place = <Part extends Point>(part: Part): Part => ({ ...part, x: building.x + facing * part.x, z: building.z + facing * part.z })
  const walls = roomWalls(building, plan).map(place)
  const fittings = plan.fittings.map(place)
  const seats = plan.seats.map((seat, i) => ({
    ...place(seat),
    id: firstSeat + seatBlocks[building.frontage!]! * seatsPerRoom + i,
    heading: seat.turn * rightAngle + (building.heading ?? 0),
    top: plan.chair.h,
  }))
  return { building, plan, facing, place, walls, fittings, seats }
}

export const walkInRooms = buildings.filter(roomPlan).map((building) => fitOut(building, roomPlan(building)!))
export const roomFor = (frontage: Front) => walkInRooms.find(({ building }) => building.frontage === frontage)!
export const solidBuildings = buildings.filter((building) => !roomPlan(building))
export const roomSeats = walkInRooms.flatMap(({ seats }) => seats)
export const roomFootings = walkInRooms.flatMap(({ walls }) => walls.filter(({ from }) => from === 0))
export const roomSolids = walkInRooms.flatMap(({ plan: { chair }, fittings, seats }) =>
  [...fittings, ...seats.map(({ x, z }) => ({ x, z, ...chair }))])

function outsideRoom({ building: { x, z, w, d }, plan: { wall } }: typeof walkInRooms[number], point: Point) {
  return Math.max(Math.abs(point.x - x) - w * half + wall, Math.abs(point.z - z) - d * half + wall)
}

// Metres from the way in. The lens closes in at the door, and keeps its length
// for someone who only walks past the outside wall.
export function doorDistance(room: typeof walkInRooms[number], point: Point) {
  const inside = outsideRoom(room, point)
  if (inside <= 0) return inside
  const { building: { x, z, d }, plan: { openings }, facing } = room
  const ahead = facing * (point.z - z) + d * half
  return Math.min(...openings.filter(({ sill }) => !sill).map((door) => Math.hypot(Math.max(0, Math.abs(facing * (point.x - x) - door.x) - door.w * half), ahead)))
}

// Feet can rise only until a hat meets the joists.
export function roomCeiling(point: Point) {
  const room = roomAt(point)
  return room ? room.plan.storey - room.plan.headroom : Infinity
}

export function roomAt(point: Point) {
  return walkInRooms.find((room) => outsideRoom(room, point) <= 0)
}

// Rooms on one street overlap in view, so a single answer decides whose lamp
// falls on the crew.
export function nearestRoom(point: Point) {
  return walkInRooms.reduce((best, room) => distance(point, room.building) < distance(point, best.building) ? room : best)
}

// The lens stops at each pier and lintel, and at the floor of the flat above.
export function roomBounds(pad: number) {
  const bounds = ({ x, z, w, d, from, to }: Slab) => ({
    min: [x - w * half - pad, from - pad, z - d * half - pad],
    max: [x + w * half + pad, to + pad, z + d * half + pad],
  })
  return walkInRooms.flatMap(({ building, plan, place, walls, fittings }) => [
    ...walls.map(bounds),
    // Glass stops the lens at the sash. The reticle still reaches through it.
    ...plan.openings.filter(({ sill }) => sill).map(({ x, w, sill, head }) => ({
      glass: true,
      ...bounds({ ...place({ x, z: (plan.wall - building.d) * half }), w, d: plan.wall, from: sill, to: head }),
    })),
    ...fittings.filter(({ h }) => h > tallFitting).map((part) => bounds({ ...part, from: 0, to: part.h })),
    bounds({ ...building, from: plan.storey, to: building.h + roofCut(building).rise }),
  ])
}
