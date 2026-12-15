import { fringe } from './assets/geometry/old-fields.ts'
import { northernTreeGeometry } from './assets/geometry/starter-scenery.ts'
import { islandTrees, northernProps } from './scenery.ts'
import { onRoadsChange } from './roads.ts'
import { groundHeight } from './terrain.ts'
import type { Point } from './world.ts'

const { lens } = fringe
const heightScale = northernTreeGeometry.silhouette.height
type Eye = Point & { y: number }

function thicket() {
  const sites = [...islandTrees(), ...northernProps().filter((p) => p.tree).map((p) => ({ ...p, height: p.size * heightScale }))]
  return sites.map(({ x, z, height }) => {
    const foot = groundHeight({ x, z })
    const stem = lens.base + height * lens.neck
    return { x, z, stem, radius: Math.max(stem, height * lens.flare), foot, bottom: foot + Math.max(height * lens.limbs, lens.shoulder), top: foot + height }
  })
}
let boughs: ReturnType<typeof thicket> | undefined
onRoadsChange(() => {
  boughs = undefined
})

// Shorten an orbit entering a trunk or the heart of a crown. Test the
// finite vertical interval too, so the lens can still slip under a branch.
// Never shorten a ray from the reticle, or hold the camera inside a tree.
export function treeArm(eye: Eye, end: Eye, maximum: number, stemsOnly = false) {
  let clear = maximum
  boughs ??= thicket()
  const u = end.x - eye.x, v = end.z - eye.z, rise = end.y - eye.y
  const square = u * u + v * v
  if (!square) return clear
  for (const tree of boughs) {
    const x = tree.x - eye.x, z = tree.z - eye.z
    if (Math.abs(x) > Math.abs(u) + tree.radius || Math.abs(z) > Math.abs(v) + tree.radius) continue
    const approach = x * u + z * v
    if (approach <= 0) continue
    const cross = x * v - z * u
    for (const stem of [false, true]) {
      if (stemsOnly && !stem) continue
      const r = stem ? tree.stem : tree.radius
      const chord = square * r * r - cross * cross
      if (chord <= 0) continue
      const half = Math.sqrt(chord)
      let entry = Math.max(0, (approach - half) / square)
      let exit = Math.min(clear, (approach + half) / square)
      if (entry >= exit) continue
      const low = stem ? tree.foot : tree.bottom
      if (rise) {
        const a = (low - eye.y) / rise, b = (tree.top - eye.y) / rise
        entry = Math.max(entry, Math.min(a, b))
        exit = Math.min(exit, Math.max(a, b))
      }
      else if (eye.y < low || eye.y > tree.top) continue
      if ((stem || entry > 0) && entry < exit) clear = entry
    }
  }
  return clear
}
