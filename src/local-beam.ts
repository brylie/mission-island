// A light that cannot reach the local view must also release the mesh
// slot on this client. Include the boom behind the walker and fade the
// last few metres to keep an approaching light from snapping on.
import type { Point } from './world.ts'

const falloff = 5
const headroom = 6

export function localBeam(at: Point, eye: Point, range: number) {
  const edge = range + headroom - Math.hypot(at.x - eye.x, at.z - eye.z)
  return Math.max(0, Math.min(1, edge / falloff))
}
