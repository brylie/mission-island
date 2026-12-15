import { createIslandMaterial } from '../materials'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { pagePull } from '../post-perches'
import { smoothstep } from '../math/smoothstep'
import { stationers as s } from './geometry/stationers'

const { desk, bookmark: b, page, cabinet: c } = s
const half = 0.5
const across = [-1, 1]
const segments = 24
const crease = 17
const pair = 2
const size = 3
const stride = size * pair
const near = 0.048
const dive = 0.373
const draw = 0.621
const drop = 0.439
const sway = 0.014
const heavy = 0.041
const rhythm = 13
const damp = 4.2
const swingRise = 0.042
const reach = 2.71
const ease = 11

// As a bill lifts the end free, an old ribbon plays out across the desk.
// Each section past the lip hangs down, carrying the weight of the tassel.
export function atlasRibbon(m: MeshFactory, root: TransformNode, front: number) {
  // Even the twisting outer edge has to clear the apron under the worktop.
  const corner = desk.z - desk.depth * half - c.fin * half - c.letter - b.thick
  const y = desk.y + b.thick
  const first = page.z + page.depth * half, lip = first - corner
  const end = lip + b.fall
  const material = createIslandMaterial(m.scene, 'Binding', b.blue)
  material.backFaceCulling = false
  const knot = m.sphere(page.x, y, front + first, b.tassel, b.tassel, b.tassel, s.honey, root, false)
  const positions: number[] = []
  const indices = []
  const normals = []
  for (let k = 0; k <= segments; k++) {
    const n = k * pair
    if (k < segments) indices.push(n, n + 1, n + pair, n + pair, n + 1, n + pair + 1)
    const along = front + first - b.length * k / segments
    positions.push(page.x - b.width * half, y, along, page.x + b.width * half, y, along)
    normals.push(0, 1, 0, 0, 1, 0)
  }
  const cloth = m.surface('Blue ribbon', [...positions], indices, material, root, undefined, normals)
  cloth.setVerticesData(VertexBuffer.PositionKind, positions, true)
  let then = -Infinity, age = -1
  function pose(released: boolean, t: number, anchor: boolean) {
    const next = released ? Math.max(0, t - pagePull) : 0
    if (!anchor || t < then || t - then > dive) age = anchor ? next : released ? reach : 0
    else age += (next - age) * (1 - Math.exp(-ease * Math.max(0, t - then)))
    then = t
    const tension = smoothstep(age / dive)
    const feed = smoothstep((age - dive) / draw)
    const down = smoothstep((age - draw) / drop)
    const extent = b.length + (end - b.length) * feed
    const grip = tension * (1 - feed)
    const swing = Math.sin(age * rhythm) * Math.exp(-Math.max(0, age - draw) * damp)
    const pinned = Math.min(lip, extent * (crease / segments + feed * (1 - crease / segments)))
    for (let k = 0; k <= segments; k++) {
      const along = k / segments
      const length = k <= crease
        ? pinned * k / crease
        : pinned + (extent - pinned) * (k - crease) / (segments - crease)
      const fall = Math.max(0, length - lip)
      const progress = fall / b.fall
      const height = page.rise + page.tongue - b.thick
      const chart = 1 - smoothstep((length - b.length) / near)
      const pull = grip * along * along
      const lift = height * chart + swingRise * pull - fall * down
      const x = page.x - b.dip * pull + progress * (sway + swing * heavy)
      const z = front + first - length + fall * down - pull * sway - progress * (b.thick + Math.abs(swing) * sway)
      for (const [j, side] of across.entries()) {
        const index = k * stride + j * size
        positions[index] = x + b.width * half * side
        positions[index + 1] = y + lift
        positions[index + pair] = z + side * c.letter * progress
      }
      if (k === segments) knot.position.set(x, y + lift, z)
    }
    cloth.updateVerticesData(VertexBuffer.PositionKind, positions, true)
    // Updating vertex extents rebuilds the bounds in desk space. Restore
    // the parent transform before either camera tests the frustum.
    cloth.computeWorldMatrix(true)
  }
  let still = false, remembered = false
  return (released: boolean, t?: number) => {
    const done = t === undefined || t < pagePull || t > pagePull + reach
    if (still && done && remembered === released) return
    pose(released, t ?? 0, !done)
    remembered = released
    still = done
  }
}
