import { wardrobeModel } from './assets/geometry/starter-furniture.ts'
import { doorstep } from './assets/geometry/cottage-threshold.ts'
import { crewHomes } from './worlds/starter/layout/places.ts'
import { starterDecorationOffsets } from './worlds/starter/layout/sites.ts'

const half = 0.5
const { cornice, door } = wardrobeModel
const depth = cornice.size[2] * half

export const lockers = crewHomes.map(({ wardrobe }) => {
  const x = wardrobe.x
  const z = wardrobe.z + starterDecorationOffsets.wardrobeZ - doorstep.locker.clearance
  const toe = door.z - door.size[2] * half
  const solid = {
    x,
    z: z + (depth + toe) * half,
    w: cornice.size[0],
    d: depth - toe,
    h: cornice.y + cornice.size[1] * half,
  }
  return { origin: { x, z }, solid }
})

export const lockerSolids = lockers.map(({ solid }) => solid)
