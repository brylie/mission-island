import type { Point } from '../world.ts'
import { offset } from '../world.ts'

const spread = 0.15
const maxSlope = 0.62

// Under a small mammal, a tangent plane on the
// ground keeps the sole, the sternum and the muzzle aligned together.
export function bankAngles(point: Point, heading: number, height: (at: Point) => number) {
  const at = { x: point.x, z: point.z, heading }
  const slope = (x: number, z: number) => {
    const difference = height(offset(at, x, z)) - height(offset(at, -x, -z))
    return Math.max(-maxSlope, Math.min(maxSlope, difference / (spread + spread)))
  }
  const pitch = -Math.atan(slope(0, spread))
  const roll = Math.atan(slope(spread, 0) * Math.cos(pitch))
  return { pitch, roll }
}
