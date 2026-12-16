import { penny, printShop } from './assets/geometry/penny-post.ts'
import { fittings } from './assets/geometry/penny-fitting.ts'
import { fingerpost, forks, highRoadPosts } from './assets/geometry/wayfinding.ts'

const half = 0.5
const { top, topY } = printShop.stand
const planks = fittings.bench.planks

// Both destinations and the people coming from either direction leave
// the same clear distance around a bench. Reserve only the upright on
// the verge, leaving room to step beneath the ends of a sign.
const upright = ({ x, z }: { x: number, z: number }) => ({
  x,
  z,
  w: fingerpost.post[0],
  d: fingerpost.post[2],
  h: fingerpost.crown,
})

export const highRoadUprights = highRoadPosts.map(upright)
export const passageSolids = [
  ...[penny.loom, penny.cradle].map((at) => ({
    ...at,
    w: top[0],
    d: planks[planks.length - 1] - planks[0] + top[2],
    h: topY + top[1] * half,
  })),
  ...forks.map(upright),
]
