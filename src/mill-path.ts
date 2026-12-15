import { groundLayer as g } from './assets/geometry/ground-layer.ts'
import { mill } from './assets/geometry/old-mill.ts'
import { clamp } from './math/noise.ts'
import { millDoor } from './mill-hall.ts'
import type { Point } from './world.ts'

const e = g.entry
const half = 0.5
// Thread the two willows between the road and old meeting house.
export function millStep(gap: number) {
  const turn = gap * e.bend
  const x = millDoor.x - e.swing * Math.sin(turn) * clamp(gap / e.apron) - gap * e.flutter * Math.sin(turn * half)
  return { x, z: millDoor.z - gap }
}

export const millPath = Array.from({ length: e.run + 1 }, (_, i) => millStep(i))
export const millPathWidth = e.width + e.width

export function millVerge(p: Point) {
  const gap = millDoor.z - p.z
  if (gap < 0 || gap > e.apron || Math.abs(p.x - millDoor.x) > mill.deck.w) return 1
  const width = e.width + e.step * clamp(1 - gap / e.throat)
  return clamp((Math.abs(p.x - millStep(gap).x) - width) / e.verge)
}
