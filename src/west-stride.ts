import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { moveTo, walkingStride } from './island-render-pose.ts'
import { walkingHeight } from './terrain.ts'
import { distance, type Pose } from './world.ts'

// The host can already be waiting while Jo is still easing through the
// last step. Drive stance and ground contact from the same rendered point.
export function westStride(root: TransformNode) {
  const gait = walkingStride()
  let cycle = 0
  return (spot: Pose, factor: number, delta: number) => {
    const { x, z, y } = root.position
    const shown = root.isEnabled()
    moveTo(root, spot, y, factor)
    root.position.y = walkingHeight(root.position)
    const metres = shown ? distance({ x, z }, root.position) / root.scaling.z : 0
    const step = gait(metres, delta, false)
    cycle += step.cycles
    return { cycle, stride: step.stride }
  }
}
