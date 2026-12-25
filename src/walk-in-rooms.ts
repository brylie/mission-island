import { schoolRoomPlan } from './assets/geometry/school-room.ts'
import { teaRoomPlan } from './assets/geometry/tea-room.ts'
import type { FootSurface } from './audio/footstep-recipes.ts'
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

type Face = 'front' | 'back' | 'west' | 'east'

// A sill at zero is a doorway, and every doorway is on the front. Windows can
// go in any wall, with x measured along it.
interface Opening { x: number, w: number, sill: number, head: number, face?: Face }

export interface RoomPlan {
  wall: number
  storey: number
  headroom: number
  floor: number
  // Without a flat above, the ceiling sits under the eaves and the room keeps its own windows only.
  upstairs: boolean
  underfoot: FootSurface
  openings: readonly Opening[]
  fittings: readonly { id: string, x: number, z: number, w: number, d: number, h: number }[]
  seats: readonly { x: number, z: number, turn: number, table: number }[]
  chair: { w: number, d: number, h: number }
}

type Front = NonNullable<StarterBuilding['frontage']>

interface Slab { x: number, z: number, w: number, d: number, from: number, to: number }

// Each room keeps its own block of seat numbers when another one opens.
const seatBlocks: Partial<Record<Front, number>> = { tea: 0, school: 1 }
const plans: Partial<Record<Front, RoomPlan>> = { tea: teaRoomPlan, school: schoolRoomPlan }

export function roomPlan({ frontage }: StarterBuilding) {
  return frontage && plans[frontage]
}

const facings = {
  front: { nx: 0, nz: -1 },
  back: { nx: 0, nz: 1 },
  west: { nx: -1, nz: 0 },
  east: { nx: 1, nz: 0 },
} as const
export const faces = ['back', 'west', 'east', 'front'] as const
type Size = Pick<StarterBuilding, 'w' | 'd'>

export const openingsIn = ({ openings }: RoomPlan, wanted: Face) => openings.filter(({ face = 'front' }) => face === wanted)

// A box against one wall: how far along it, how wide, how far in from the
// outside and how thick. The walls, windows, boards and lining all use it.
export function against(face: Face, { w, d }: Size, along: number, width: number, inset: number, thick: number) {
  const { nx, nz } = facings[face]
  return nx
    ? { x: nx * (w * half - inset), z: along, w: thick, d: width }
    : { x: along, z: nz * (d * half - inset), w: width, d: thick }
}

// The wall list in the building's own space, origin at the middle of the floor.
// Drawing, walking, cargo and the camera all read it, so none can disagree.
export function roomWalls({ w, d }: Size, plan: RoomPlan): Slab[] {
  const { wall, storey } = plan
  return faces.flatMap((face) => {
    const long = facings[face].nz !== 0
    const end = long ? w * half : d * half - wall
    const slab = (from: number, to: number, bottom = 0, top = storey) =>
      ({ ...against(face, { w, d }, (from + to) * half, to - from, wall * half, wall), from: bottom, to: top })
    const walls: Slab[] = []
    let left = -end
    for (const { x, w: width, sill, head } of openingsIn(plan, face)) {
      const start = x - width * half, stop = x + width * half
      walls.push(slab(left, start))
      if (sill > 0) walls.push(slab(start, stop, 0, sill))
      walls.push(slab(start, stop, head))
      left = stop
    }
    return [...walls, slab(left, end)]
  })
}

function fitOut(building: StarterBuilding, plan: RoomPlan) {
  // Public fronts face one side of High Street or the other.
  const facing = Math.cos(building.heading ?? 0) < 0 ? -1 : 1
  if (plan.seats.length > seatsPerRoom) throw new Error(`${building.frontage} has more chairs than its block of numbers`)
  const place = <Part extends Point>(part: Part): Part => ({ ...part, x: building.x + facing * part.x, z: building.z + facing * part.z })
  const walls = roomWalls(building, plan).map(place)
  const fittings = plan.fittings.map(place)
  const seats = plan.seats.map((seat, i) => ({
    ...place(seat),
    id: firstSeat + seatBlocks[building.frontage!]! * seatsPerRoom + i,
    heading: seat.turn * rightAngle + (building.heading ?? 0),
    top: plan.floor + plan.chair.h,
  }))
  return { building, plan, facing, place, walls, fittings, seats }
}

export const walkInRooms = buildings.filter(roomPlan).map((building) => fitOut(building, roomPlan(building)!))
export const roomFor = (frontage: Front) => walkInRooms.find(({ building }) => building.frontage === frontage)!
export const solidBuildings = buildings.filter((building) => !roomPlan(building))
export const roomSeats = walkInRooms.flatMap(({ seats }) => seats)
export const roomFootings = walkInRooms.flatMap(({ walls }) => walls.filter(({ from }) => from === 0))
// Cargo flies, so it also meets the walls above doors and windows, and the storey above the ceiling.
export const cargoWalls = walkInRooms.flatMap(({ building, plan, walls }): Slab[] =>
  [...walls, { x: building.x, z: building.z, w: building.w, d: building.d, from: plan.storey, to: building.h }])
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

// The boards run under the walls to the doorstep, so a boot meets them there.
// Outside there is no floor, and the seabed stays below zero.
export function roomFloor({ x, z }: Point) {
  const room = walkInRooms.find(({ building: b }) => Math.abs(x - b.x) <= b.w * half && Math.abs(z - b.z) <= b.d * half)
  return room ? room.plan.floor : -Infinity
}

export function roomAt(point: Point) {
  return walkInRooms.find((room) => outsideRoom(room, point) <= 0)
}

// Rooms on one street overlap in view, so a single answer decides which one
// shelters the camera.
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
    ...plan.openings.filter(({ sill }) => sill).map(({ x, w, sill, head, face = 'front' }) => ({
      glass: true,
      ...bounds({ ...place(against(face, building, x, w, plan.wall * half, plan.wall)), from: sill, to: head }),
    })),
    ...fittings.filter(({ h }) => h > tallFitting).map((part) => bounds({ ...part, from: 0, to: part.h })),
    bounds({ ...building, from: plan.storey, to: building.h + roofCut(building).rise }),
  ])
}
