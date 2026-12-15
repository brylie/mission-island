import { westWalk as w } from './assets/geometry/west-track.ts'
import type { Point } from './world.ts'

export const westFooting = w.points.map(([x, z]) => ({ x, z }))
const strides = westFooting.slice(1).map((next, i) => {
  const { x, z } = westFooting[i]
  const length = Math.hypot(next.x - x, next.z - z)
  return { x, z, length, dx: (next.x - x) / length, dz: (next.z - z) / length }
})
export const westSails = w.threads.map(([along, side]) => {
  let left: number = along
  for (const { x, z, length, dx, dz } of strides) {
    if (left <= length) return { x: x + left * dx + side * dz, z: z + left * dz - side * dx, dx, dz, side: Math.sign(side) }
    left -= length
  }
  throw new Error('Sail falls beyond the last foot of the Westfell walk')
})

const [start, end] = [westFooting[0], westFooting[westFooting.length - 1]]
export function westWear({ x, z }: Point, fleck: number, breadth = 1) {
  const margin = w.edge * breadth
  if (x > start.x + margin || x < end.x - margin || z < start.z - margin || z > end.z + margin) return 1
  let worn = 0
  for (const s of strides) {
    if (x > s.x + margin || x < s.x - s.length - margin) continue
    const a = x - s.x, b = z - s.z
    const t = Math.max(0, Math.min(s.length, a * s.dx + b * s.dz))
    const gap = Math.hypot(a - t * s.dx, b - t * s.dz)
    const pressure = Math.max(0, 1 - gap / ((w.step + fleck * w.grain) * breadth))
    worn = Math.max(worn, pressure)
  }
  return 1 - worn * (w.trim + (fleck - 1) * w.grain)
}

export function westShrub<T extends Point & { scale: number }>(p: T) {
  const scale = Math.max(w.clipped, westWear(p, 1, w.aisle))
  return scale < 1 ? { ...p, scale: p.scale * scale } : p
}
