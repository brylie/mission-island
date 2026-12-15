import { outfitter } from './assets/geometry/outfitter.ts'
import { clothingCounter } from './farm.ts'
import { starterDecorationOffsets, starterSiteProps } from './worlds/starter/layout/sites.ts'

const half = 0.5
const { cap, counter, rail } = outfitter
const origin = starterSiteProps.find((site) => site.site === 'market')!

// The hat and wool fill the landing space above the old freight cases.
// A fitted top gives the street a solid display and cargo a real surface.
export const counterFitting = {
  x: clothingCounter.x + counter.center - origin.x,
  mount: clothingCounter.z + starterDecorationOffsets.clothingCounterZ - origin.z,
}
export const marketCover = {
  x: origin.x + counterFitting.x,
  z: origin.z + counterFitting.mount + rail.wall + cap.depth * half,
  w: rail.width + cap.overhang,
  h: cap.top,
  d: cap.depth,
}
