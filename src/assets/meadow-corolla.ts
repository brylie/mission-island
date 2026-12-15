import { foldingFlowers as g } from './geometry/interactive-shader-models.ts'
import type { MeshData, Vec3 } from './trees/tree-mesh.ts'
import { lobe } from './trees/flower-head.ts'

const tau = Math.PI + Math.PI
const half = 0.5
const xyz = 3
const uv = 2
const { petals: p } = g

// First coordinate measures distance from the hinge. The second keeps
// the petal's actual bearing, including its little twist, through the fold.
export function meadowCorolla(mesh: MeshData, at: Vec3, random: () => number) {
  for (let j = 0; j < p.count; j++) {
    const turn = (j + random() * p.angleJitter) / p.count
    const a = turn * tau
    const dx = Math.cos(a), dz = Math.sin(a)
    const start = mesh.positions.length
    lobe(mesh, [at[0] + dx * p.mid, at[1], at[2] + dz * p.mid], {
      angle: a,
      tint: p.cream,
      lift: p.rise,
      fold: p.turn,
      vein: p.lip,
      span: p.span,
      edges: p.edges,
    })
    for (let i = start; i < mesh.positions.length; i += xyz) {
      const along = (mesh.positions[i] - at[0]) * dx + (mesh.positions[i + uv] - at[2]) * dz
      const k = i / xyz * uv
      mesh.uvs[k] = half + half * (along - p.mid) / p.span[0]
      mesh.uvs[k + 1] = turn
    }
  }
}

export function vergeLeaf(mesh: MeshData, x: number, y: number, z: number, angle: number, height: number) {
  const { leaf } = g
  for (const sign of [-1, 1]) {
    const a = sign * leaf.skew + angle
    const span = leaf.span[0]
    const h = y + height * (leaf.mid + sign * leaf.offset)
    lobe(mesh, [x + span * Math.cos(a), h, z + span * Math.sin(a)], {
      angle: a,
      lift: leaf.rise,
      fold: leaf.turn,
      span: leaf.span,
      edges: leaf.edges,
      tint: p.cream,
    })
  }
}
