import { hanging } from './assets/geometry/mill-hanging.ts'
import { millRoom } from './assets/geometry/mill-room.ts'
import { mill } from './assets/geometry/old-mill.ts'
import { lanternWater } from './assets/geometry/lantern-site.ts'

const half = 0.5
const { bay, heights, fixtures } = mill
const h = lanternWater.hall
const span = h.w * half
const rear = h.d * half
const wing = span - bay.door
const wall = (x: number, z: number, w: number, d: number, height: number = heights.eaves) => ({ x: x + h.x, z: z + h.z, w, d, h: height })
const apron = fixtures.z - fixtures.table[2] * half
export const countingDesk = wall(0, (apron + rear) * half, fixtures.table[0], rear - apron, millRoom.screen.rise)
const seatTop = fixtures.seat + fixtures.bench[1] * half
const pad = hanging.pad
export const bench = wall(0, fixtures.apron, fixtures.bench[0], fixtures.bench[2], seatTop)
const millWalls = [
  wall(0, rear, h.w, bay.frame),
  countingDesk,
  bench,
  ...pad.places.map(([x, , shift]) => wall(x, fixtures.apron + shift, pad.w, pad.d, seatTop + pad.foam)),
  ...[-1, 1].flatMap((side) => [
    wall(side * span, 0, bay.frame, h.d),
    wall(side * (span + bay.door) * half, -rear, wing, bay.frame),
  ]),
]
// Camera bounds start at the foundation. Cargo and walking supports
// start on the finished floor, a little higher.
export const millSupports = millWalls.map((piece) => ({ ...piece, h: piece.h - heights.threshold }))
export const millDoor = { x: h.x, z: h.z - rear }
export const millApproach = { x: h.x, z: millDoor.z - mill.gap }
export const millShelter = { x: h.x, z: h.z, width: h.w, depth: h.d, y: h.y + heights.eaves, ridge: h.y + heights.ridge }
// A camera can pass below the timber lintel, never through an end wall.
export function millBounds(pad: number) {
  function box({ x, z, w, d, h: height }: ReturnType<typeof wall>, start = 0) {
    return {
      min: [x - w * half - pad, h.y + start - pad, z - d * half - pad],
      max: [x + w * half + pad, h.y + height + pad, z + d * half + pad],
    }
  }
  return [
    ...millWalls.map((piece) => box(piece)),
    box(wall(0, -rear, h.w, bay.frame, heights.ridge), heights.girt),
    box(wall(0, 0, h.w + bay.overhang, h.d + bay.overhang, heights.ridge), heights.eaves),
  ]
}
