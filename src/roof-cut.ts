import type { StarterBuilding } from './worlds/starter/layout/places.ts'
import { coastalDetails as style } from './assets/geometry/coastal-architecture.ts'
import { houseRoofRise, starterHouseModel } from './assets/geometry/starter-house.ts'

const { depthOverhang, pitchDepth } = starterHouseModel.roof

// The authored rises suit a house `pitchDepth` deep. A deeper house keeps that
// pitch and lifts its ridge, so dormers and gutters still meet the slope.
export function roofCut({ frontage, d }: Pick<StarterBuilding, 'frontage' | 'd'>) {
  const cut = frontage && Object.hasOwn(style.roofs, frontage)
    ? style.roofs[frontage as keyof typeof style.roofs]
    : { rise: houseRoofRise, bias: 0, eave: depthOverhang }
  const rise = cut.rise * Math.max(1, d / pitchDepth)
  return { ...cut, rise, authored: cut.rise, lift: rise - cut.rise }
}
