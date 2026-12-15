import { windRose as g } from './assets/geometry/wind-rose.ts'
import { sidewalkLift } from './assets/geometry/route-profiles.ts'
import type { Point } from './world.ts'

export const roseHeight = sidewalkLift + g.lift

export function onRose({ x, z }: Point) {
  const dx = x - g.x, dz = z - g.z
  return dx * dx + dz * dz <= g.radius * g.radius
}
