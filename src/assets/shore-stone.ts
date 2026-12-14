import type { Material } from '@babylonjs/core/Materials/material'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { rockBlockFacets } from '../granite-blocks'
import type { MeshFactory } from '../island-meshes'
import { graniteOutcropFinish } from './geometry/granite-outcrops'
import { facetBatch } from './stone-facets'

const half = 0.5
const seedStretch = 1.618034

// Share the upland joint block's superellipse rings, lean and fracture normals.
// A portable specimen has a closed underside and no dependency on the height
// of the island at the origin of its turntable.
export function shoreStone(m: MeshFactory, origin: { x: number, y: number, z: number }, width: number, height: number, depth: number, heading: number, finish: Material, parent?: TransformNode, embedded = false) {
  const root = parent ?? new TransformNode('Shore stones', m.scene)
  const tone = Math.abs(Math.sin(origin.x * seedStretch + origin.z + width + heading))
  const slab = { dx: 0, dz: 0, base: -height * half, width: depth, length: width, height, heading: -heading, form: tone > half ? 'block' as const : 'boulder' as const }
  const facets = rockBlockFacets({ x: origin.x, z: origin.z, kind: 'clitter', ground: origin.y, slabs: [slab], reach: width, top: origin.y + height * half, tone }, 0, embedded)
  const batch = facetBatch(graniteOutcropFinish.repeatsPerMetre)
  for (const { corners, normal } of facets) {
    const top = normal[1] / Math.hypot(...normal) > graniteOutcropFinish.topNormalY
    batch.face(corners, top ? graniteOutcropFinish.top : graniteOutcropFinish.side, tone)
  }
  const rock = batch.mesh(m, 'Wave-worn stone', finish, root)
  if (!parent) m.batchModel(root)
  return rock
}
