import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { truckBed } from './assets/geometry/flatbed'
import type { Point } from './world'

const reach = 8
const avoid = 1.93
const lift = 2.65
const fade = 0.74
const near = 0.1
const center = 0.15

// Rise over a nearby tailgate when it lies between the walker and lens.
// Evaluate the distance of the bed to the horizontal boom segment.
export function truckLift(at: Point, truck: TransformNode | undefined, eye: Point, seated: boolean) {
  if (!truck || seated) return 0
  const x = truck.position.x - at.x
  const z = truck.position.z - at.z
  if (Math.abs(x) > reach || Math.abs(z) > reach) return 0
  const u = eye.x - at.x, v = eye.z - at.z
  const length = u * u + v * v
  if (length < near) return 0
  const yaw = truck.rotation.y
  let rise = 0
  for (const offset of [truckBed.center, center]) {
    const dx = x + offset * Math.sin(yaw), dz = z + offset * Math.cos(yaw)
    const t = Math.max(0, Math.min(1, (u * dx + v * dz) / length))
    const gap = Math.hypot(dx - t * u, dz - t * v)
    rise = Math.max(rise, Math.min(1, (avoid - gap) / fade, t / near))
  }
  return rise * lift
}
