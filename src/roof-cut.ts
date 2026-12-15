import type { StarterBuilding } from './worlds/starter/layout/places.ts'
import { coastalDetails as style } from './assets/geometry/coastal-architecture.ts'
import { houseRoofRise, starterHouseModel } from './assets/geometry/starter-house.ts'

export function roofCut(front: StarterBuilding['frontage']) {
  return front && Object.hasOwn(style.roofs, front)
    ? style.roofs[front as keyof typeof style.roofs]
    : { rise: houseRoofRise, bias: 0, eave: starterHouseModel.roof.depthOverhang }
}
