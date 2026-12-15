import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Snapshot } from './protocol.ts'
import { rockerLift } from './sky-fold.ts'
import { deckTop } from './ferry-repair.ts'
import { routeContactHeight } from './route-contact.ts'
import type { Point } from './world.ts'

const raisedMargin = 0.075
const limit = 0.163
const attention = 4.2
const look = 0.648
const visible = 1.81
const glance = 0.65

// Sample only the two ends of each sole. Don't reach for the bank when
// standing at a drop, or for the ground below a walkable surface.
export function shoesAt(root: TransformNode, support?: { y: number, ferryOpen: boolean, state?: Snapshot }) {
  const { x, y, z } = root.position
  const scale = root.scaling
  const heading = root.rotation.y
  const cos = Math.cos(heading), sin = Math.sin(heading)
  const ground = (at: Point) => support?.ferryOpen ? Math.max(routeContactHeight(at), deckTop(at)) : routeContactHeight(at)
  const surface = (at: Point) => ground(at) + (support?.state ? rockerLift(at, support.state) : 0)
  const base = surface(root.position)
  const bias = (level: number) => Math.max(-limit, Math.min(limit, (level - y) / scale.y))
  // Loose cargo and raised props have a flat top. Use the host contact when
  // it is higher than both the path and the open deck.
  if (support && support.y > base + raisedMargin) return { floor: () => 0, bias: bias(support.y) }
  const floor = (side: number, along: number) => {
    const height = surface({ x: x + cos * side * scale.x + sin * along * scale.z, z: z - sin * side * scale.x + cos * along * scale.z })
    return Math.max(-limit, Math.min(limit, (height - base) / scale.y))
  }
  return { floor, bias: bias(base) }
}

export function attentionTo(root: TransformNode, partner: Point | undefined) {
  if (!partner) return 0
  const x = partner.x - root.position.x, z = partner.z - root.position.z
  const gap = Math.hypot(x, z)
  if (gap > attention || !gap) return 0
  const angle = Math.atan2(x, z) - root.rotation.y
  const yaw = Math.atan2(Math.sin(angle), Math.cos(angle))
  if (Math.abs(yaw) > visible) return 0
  return Math.max(-look, Math.min(look, yaw * glance)) * Math.min(1, attention - gap)
}
