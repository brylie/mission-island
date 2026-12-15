import type { MeshData } from './assets/trees/tree-mesh.ts'
import type { Planting } from './worlds/starter/highwood-planting.ts'
import type { Seat } from './woodland-sites.ts'

const stride = 3
const end = 2
const near = 0.00000001
const grazing = 0.00001
const toe = 0.0016
const limit = 0.6
const range = 1.6

// Project triangles into an elevation through the tree. A horizontal
// ray from a toe at (u,v) intersects a facet at depth w. With the axes
// exchanged, the same test finds the top of a sloping branch.
interface Sample { u: number, v: number, w: number }

function hit(a: Sample, b: Sample, c: Sample, u: number, v: number) {
  const x = b.u - a.u, y = b.v - a.v
  const p = c.u - a.u, q = c.v - a.v
  const det = x * q - y * p
  if (Math.abs(det) < near) return
  const i = ((u - a.u) * q - (v - a.v) * p) / det
  const j = ((v - a.v) * x - (u - a.u) * y) / det
  if (i < -grazing || j < -grazing || i + j > 1 + grazing) return
  return a.w + i * (b.w - a.w) + j * (c.w - a.w)
}

export function treeFaces(bark: MeshData, plant: Planting, base: number, heading: number) {
  const c = Math.cos(plant.heading - heading), s = Math.sin(plant.heading - heading)
  const { indices, positions } = bark
  const side: Sample[] = [], plan: Sample[] = []
  for (let i = 0; i < positions.length; i += stride) {
    const x = positions[i], y = positions[i + 1], z = positions[i + end]
    const u = (x * c + z * s) * plant.scale
    const v = y * plant.scale + base
    const w = (z * c - x * s) * plant.scale
    side.push({ u, v, w })
    plan.push({ u, v: w, w: v })
  }
  const sin = Math.sin(heading), cos = Math.cos(heading)
  return (axis: Seat, up = false) => {
    const x = axis.x - plant.x, z = axis.z - plant.z
    const u = x * cos - z * sin, w = z * cos + x * sin
    const points = up ? plan : side
    const v = up ? w : axis.y, start = up ? axis.y : w
    let best = Infinity
    for (let i = 0; i < indices.length; i += stride) {
      const a = points[indices[i]], b = points[indices[i + 1]], t = points[indices[i + end]]
      if ((v > a.v && v > b.v && v > t.v) || (v < a.v && v < b.v && v < t.v)) continue
      const value = hit(a, b, t, u, v)
      if (value === undefined) continue
      const extent = value - start
      if (extent > axis.radius * limit && extent < range * axis.radius
        && Math.abs(extent - axis.radius) < Math.abs(best - axis.radius)) best = extent
    }
    return Number.isFinite(best) ? best - toe : axis.radius - toe
  }
}
