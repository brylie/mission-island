import type { Point } from './world.ts'
import { grounds, summerKit } from './assets/geometry/recreation.ts'
const { rim, peg, volley, marks, rest, guard } = summerKit
const half = 0.5
export const hoop = { x: grounds.hoops.x, z: grounds.hoops.z + rim.end, y: rim.height }
export const stake = { x: grounds.shoes.x, z: grounds.shoes.z + peg.stop }
export const post = { x: hoop.x, z: hoop.z + rim.stand, w: rim.post, d: rim.post, h: rim.height + rim.rise - rim.bottom }

export const netPosts = [-1, 1].map((side) => ({
  x: grounds.beach.x,
  z: grounds.beach.z + side * grounds.beach.d * half,
  w: volley.post,
  d: volley.post,
  h: volley.top + volley.tape,
}))

export const bench = { ...rest, x: grounds.hoops.x + rest.x, z: grounds.hoops.z + rest.z }
export const backstops = [
  { x: grounds.hoops.x, z: grounds.hoops.z + grounds.hoops.d * half, w: grounds.hoops.w, d: guard.depth, h: guard.height },
  { x: grounds.hoops.x + grounds.hoops.w * half, z: grounds.hoops.z, w: guard.depth, d: grounds.hoops.d, h: guard.height },
]

export const playgroundSolids = [bench, ...backstops, post, ...netPosts]

const quarterTurn = Math.PI * half
export const pitches = {
  hoops: { x: grounds.hoops.x, z: grounds.hoops.z - marks.line, heading: 0 },
  bowls: { x: grounds.bowls.x - marks.roll, z: grounds.bowls.z, heading: quarterTurn },
  shoes: { x: grounds.shoes.x, z: grounds.shoes.z + peg.line, heading: 0 },
  beach: { x: grounds.beach.x - marks.lob, z: grounds.beach.z, heading: quarterTurn },
}

export function inThrowBox(player: Point) {
  const edge = summerKit.bocce.box * half
  return Math.abs(player.x - pitches.bowls.x) <= edge && Math.abs(player.z - pitches.bowls.z) <= edge
}
