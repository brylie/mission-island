import { walkFootings } from './assets/geometry/sailmakers-walk.ts'
import { loftFootprints } from './boat-loft.ts'
import { gardens, greenTrees } from './assets/geometry/seabrook-gardens.ts'
import { gathering, greenModel } from './assets/geometry/green-life.ts'
import { crewHomes } from './world.ts'

const half = 0.5

function gardenRoom({ building: { x, z, d } }: typeof crewHomes[number]) {
  const back = z + d * half
  const place = (part: typeof gathering.piano | typeof gathering.settle | typeof gathering.floor) =>
    ({ ...part, x: x + part.x, z: back + part.z })
  return { x, z: back, piano: place(gathering.piano), settle: place(gathering.settle), floor: place(gathering.floor) }
}

export const rooms = crewHomes.map(gardenRoom)
const posts = rooms.flatMap(({ floor }) => [-1, 1].map((side) => ({ x: floor.x + side * floor.w * half, z: floor.z + floor.d * half, w: gardens.trunkWidth * half, d: gardens.trunkWidth * half, h: gathering.bell.h })))
const avenue = greenTrees.map(([x, z, h]) => ({ x, z, w: gardens.trunkWidth, d: gardens.trunkWidth, h }))
// The authored h is the worktop. Bound the joinery all the way to its lintel.
export const printStand = { ...gathering.stall, h: greenModel.stall.height + greenModel.stall.post * half }
export const greenFootprints = [...walkFootings, ...loftFootprints, ...posts, ...avenue, printStand, gathering.bell, gathering.bench, gathering.blowdown, gathering.archive, ...rooms.flatMap(({ piano, settle, floor }) => [piano, settle, floor])]
