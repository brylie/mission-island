import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { groundHeight } from '../terrain'
import type { MeshFactory } from '../island-meshes'
import { westPosts } from '../west-track'
import { westWalk } from './geometry/west-track'

const half = 0.5

// The two bands wrap around the post so the return walk has the same clue.
export function trailPosts(m: MeshFactory, part: TransformNode) {
  const { timber, paint } = westWalk
  const wood = m.paintSurface('wood', timber.colour)
  for (const point of westPosts) {
    const { x, z } = point
    const base = groundHeight(point)
    const centre = base + (timber.height - timber.buried) * half
    m.cylinder(x, centre, z, timber.tip, timber.foot, timber.height + timber.buried, timber.sides, wood, part)
    for (const [i, colour] of [paint.cream, paint.teal].entries()) {
      const y = base + timber.height - paint.top - i * paint.height
      m.cylinder(x, y, z, paint.diameter, paint.diameter, paint.height, timber.sides, colour, part, false)
    }
  }
}
