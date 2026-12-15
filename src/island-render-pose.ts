import { poolDeck, waterAt } from './lantern-water.ts'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { barrowWalk } from './barrow-gait.ts'
import type { Snapshot } from './protocol.ts'
import { waterDepth } from './terrain.ts'
import { crewHipHeight } from './world.ts'
import type { Pose } from './world.ts'

const piRadiansPerTurn = 2
const swimmerSurfaceMargin = 0.08
const rippleMinimumDepth = 0.04

export function waterActors(snapshot?: Snapshot) {
  return snapshot?.players.filter((player) => player.connected && !player.seat
    && (player.swimming || (!player.truckSurface && poolDeck(player) === undefined && player.y <= waterAt(player) + swimmerSurfaceMargin && waterDepth(player) > rippleMinimumDepth))) ?? []
}

// How far each leg swings from vertical, in radians, grows with pace up to
// the widest stride the model can take.
const swingPerPace = 0.072
const widestSwing = 0.92
const narrowestSwing = 0.05
// The pace at which a crew member pushing the barrow reaches a full stride.
const barrowFullStridePace = 0.9

export const crewSwing = (pace: number) => Math.min(widestSwing, pace * swingPerPace)

// Preserve the established cadence for sound and pose. During stance the
// supporting shoe now travels back by exactly this distance per cycle.
export const strideCycleMetres = (swing: number) => piRadiansPerTurn * Math.PI * crewHipHeight * Math.max(narrowestSwing, swing)

export function walkGait(step: number, elapsed: number, pushing: boolean) {
  const pace = elapsed > 0 ? step / elapsed : 0
  const stride = pushing ? Math.min(1, pace / barrowFullStridePace) : crewSwing(pace)
  return { cycles: step / (pushing ? barrowWalk.cycleMetres : strideCycleMetres(stride)), stride }
}

// The host samples movement more sparsely than a fast renderer. Average
// the size of the next swing, keeping phase tied to actual ground travel.
const swingResponse = 10
const stillSpeed = 0.045
export function walkingStride() {
  let stride = 0
  return (step: number, elapsed: number, pushing: boolean) => {
    const next = walkGait(step, elapsed, pushing)
    if (pushing || step <= stillSpeed * elapsed) {
      stride = 0
      return pushing ? next : { cycles: 0, stride }
    }
    stride += (next.stride - stride) * (stride ? 1 - Math.exp(-elapsed * swingResponse) : 1)
    return { cycles: step / strideCycleMetres(stride), stride }
  }
}

// Past this distance a node is placed at its new pose without easing.
const placeBeyondMetres = 14

export function moveTo(node: TransformNode, pose: Pose, y: number, factor: number) {
  if (!node.isEnabled() || Math.hypot(node.position.x - pose.x, node.position.z - pose.z) > placeBeyondMetres) {
    node.position.set(pose.x, y, pose.z)
    node.rotation.y = pose.heading
  }
  else {
    node.position.x += (pose.x - node.position.x) * factor
    node.position.y += (y - node.position.y) * factor
    node.position.z += (pose.z - node.position.z) * factor
    const turn = pose.heading - node.rotation.y
    node.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * factor
  }
  node.setEnabled(true)
}
