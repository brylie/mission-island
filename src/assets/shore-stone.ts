import type { Material } from '@babylonjs/core/Materials/material'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { rockBlockFacets } from '../granite-blocks'
import type { MeshFactory } from '../island-meshes'
import { tideProfile, graniteOutcropFinish, strandFinish as salt } from './geometry/granite-outcrops'
import { valueNoise } from '../math/noise'
import { smoothstep } from '../math/smoothstep'
import { facetBatch, type Corner } from './stone-facets'

const half = 0.5
const seedStretch = 1.618034
const { rind } = graniteOutcropFinish

// Colour the actual vertices. A small outcrop has no need for another
// texture lookup or a per-frame material just for patches of lichen.
function weathering(centre: number, height: number, tone: number, worn: boolean) {
  const values = new Map<Corner, Corner>()
  return (corner: Corner): Corner => {
    const known = values.get(corner)
    if (known) return known
    const [x, y, z] = corner
    const up = (y - centre) / height + half
    const high = smoothstep((up - rind.toe) / (rind.rim - rind.toe))
    const grain = valueNoise(x + y * rind.lean, z - y, rind.cells, rind.seed, rind.cells, false)
    const spot = valueNoise(x - z, y + z * rind.lean, rind.scale, rind.seed, rind.scale, false)
    const leaf = smoothstep((grain * rind.main + spot * (1 - rind.main) - rind.stain) / (rind.lichen - rind.stain))
    const damp = 1 - (1 - high) * rind.shade
    const gain = damp * (rind.dark + rind.tone * tone + (spot - half) * rind.spark)
    const dye: Corner = [gain * (1 - leaf * rind.red), gain * (1 + leaf * rind.green), gain * (1 - leaf * rind.blue)]
    if (worn) {
      // Break broad areas of saturated lichen into damp mineral and oxide.
      const grey = gain * (salt.day + salt.seam * (grain - half))
      dye[0] = grey * (1 - salt.slip * leaf) + salt.mark * dye[0]
      dye[1] = salt.green * grey + salt.mark * dye[1]
      dye[2] = salt.blue * grey * (1 - salt.low * leaf) + salt.mark * dye[2]
    }
    values.set(corner, dye)
    return dye
  }
}

// Preserve each facet's original plane. Add samples on long, exposed
// triangles only, so damp streaks can cross a slab between its corners.
function colourFace(batch: ReturnType<typeof facetBatch>, corners: Corner[], tint: readonly [number, number, number], phase: number, budget: number) {
  const [a, b, c] = corners
  const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])
  const rise = Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1])
  if (!budget || (rise < rind.sample && Math.abs(area) < rind.patch)) {
    batch.face(corners, tint, phase)
    return
  }
  const ab = midway(a, b), ac = midway(a, c), bc = midway(b, c)
  for (const piece of [[a, ab, ac], [ab, b, bc], [ac, bc, c], [ab, bc, ac]]) {
    colourFace(batch, piece, tint, phase, budget - 1)
  }
}
function midway(a: Corner, b: Corner): Corner {
  return [(a[0] + b[0]) * half, (a[1] + b[1]) * half, (a[2] + b[2]) * half]
}

// Share the upland joint block's superellipse rings, lean and fracture normals.
// A portable specimen has a closed underside and no dependency on the height
// of the island at the origin of its turntable.
export function shoreStone(m: MeshFactory, origin: { x: number, y: number, z: number }, width: number, height: number, depth: number, heading: number, finish: Material, parent?: TransformNode, embedded = false, worn = false) {
  const root = parent ?? new TransformNode('Shore stones', m.scene)
  const tone = Math.abs(Math.sin(origin.x * seedStretch + origin.z + width + heading))
  const slab = { dx: 0, dz: 0, base: -height * half, width: depth, length: width, height, heading: -heading, form: tone > half ? 'block' as const : 'boulder' as const }
  const facets = rockBlockFacets({ x: origin.x, z: origin.z, kind: 'clitter', ground: origin.y, slabs: [slab], reach: width, top: origin.y + height * half, tone }, 0, embedded, worn)
  const batch = facetBatch(graniteOutcropFinish.repeatsPerMetre, weathering(origin.y, height, tone, worn))
  for (const { corners, normal } of facets) {
    const up = normal[1] / Math.hypot(...normal)
    const style = worn ? tideProfile : graniteOutcropFinish
    const share = worn ? smoothstep((up - tideProfile.cheeks) / tideProfile.cap) : Number(up > graniteOutcropFinish.topNormalY)
    const tint = style.side.map((v, i) => v + share * (style.top[i] - v)) as Corner
    colourFace(batch, corners, tint, tone, rind.cuts)
  }
  const rock = batch.mesh(m, 'Wave-worn stone', finish, root)
  if (!parent) m.batchModel(root)
  return rock
}
