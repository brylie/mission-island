import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { smoothstep } from '../math/smoothstep.ts'
import { holdPoint } from './crew-reach.ts'
import { playPieces, summerKit } from './geometry/recreation.ts'
import { crewHipHeight } from './geometry/crew-clothing.ts'

const { palms: kit } = summerKit
export const ballSocketName = (id: number) => `Play grip ${id}`
export interface PlayGrip { id: number, power: number, released?: boolean }

// This unscaled socket follows the interpolated actor, so turnaround and
// height changes move the hands and ball together without scaling the ball.
export function cradle(socket: TransformNode, height: number, grip: PlayGrip) {
  const { site } = playPieces[grip.id]
  const pose = kit[site]
  const u = smoothstep(grip.power / pose.ready)
  const { rest, set } = pose
  const [x, y, z] = rest.map((v, i) => v + (set[i] - v) * u)
  socket.position.set(x, crewHipHeight + (y - crewHipHeight) * height, z)
}

export function playArm(arm: TransformNode, socket: TransformNode, sign: number, grip: PlayGrip) {
  const { site, r } = playPieces[grip.id]
  const pair = site === 'hoops' || site === 'beach'
  if (sign < 0 && !pair) return
  if (grip.released) {
    if (site === 'beach') return sign > 0 ? kit.strike : kit.guide
    if (site === 'hoops') return grip.power < summerKit.dynamics.pass ? kit.pass : sign > 0 ? kit.shoot : kit.guide
    return kit.swing
  }
  const pad = pair ? (sign > 0 ? kit.scoop : kit.steady) : kit.small
  // Bring the guide hand in as the lift crosses the body. The carrying
  // palm stays tucked under the ball even when the other arm is relaxed.
  const ease = pair ? smoothstep((kit.join - socket.position.x) / kit.gather) : 1
  if (sign < 0 && !ease) return
  const rest = sign < 0 ? 1 : ease
  const point = new Vector3(sign * pad[0] * rest, pad[1], pad[2]).normalize().scaleInPlace(site === 'shoes' ? summerKit.peg.flat : r)
  const target = Vector3.TransformCoordinates(point, socket.computeWorldMatrix(true))
  const pose = holdPoint(arm, target, sign)
  return sign < 0 ? { arm: pose.arm * ease, side: pose.side * ease, elbow: pose.elbow * ease } : pose
}
