import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'

const count = 6
const components = 3
const quarter = 0.25
const stripe = 0.68

// Bow first along local -X. Outward faces use Babylon's left-handed
// winding. Close the stem as well as the transom for views from below.
export function clinker(stations: readonly (readonly number[])[]) {
  const positions: number[] = [], indices: number[] = []
  for (const [x, y, bottom, beam, chine] of stations) {
    const start = positions.length / components
    const flared = bottom + quarter * (y - bottom)
    positions.push(x, y, -beam, x, flared, -chine, x, bottom, -chine * stripe, x, bottom, chine * stripe, x, flared, chine, x, y, beam)
    for (let j = 0; j < count; j++) {
      const current = start + j, next = start + (j + 1) % count
      if (start) indices.push(current - count, next, current, next, current - count, next - count)
      if (j === 0 || j === count - 1) continue
      if (!start) indices.push(start, next, current)
      if (start === (stations.length - 1) * count) indices.push(start, current, next)
    }
  }
  return { positions, indices }
}

export function plankHull(m: MeshFactory, root: TransformNode, stations: Parameters<typeof clinker>[0], colour: string) {
  const { positions, indices } = clinker(stations)
  const hull = m.surface('Clinker hull', positions, indices, colour, root)
  m.shadows.addShadowCaster(hull, false)
  return hull
}
