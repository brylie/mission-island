import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { smoothstep } from '../math/smoothstep'
import { groundHeight } from '../terrain'
import { rope } from './boat-loft'
import { headwaters as bend } from './geometry/headwaters'
import { pickupWinch as w } from './geometry/response-pickup'
import { batchRigidParts, fleetPaint, type VehicleBodywork } from './vehicle-kit'

const half = 0.5
const { line, drum, roller, hook } = w

// Use the very same ground contact and yaw for the moving branch and the hook.
export function pulledBranch(progress: number) {
  const t = smoothstep((progress - line.travel) / (1 - line.travel - line.travel))
  const mix = (a: number, b: number) => a + (b - a) * t
  const p = { x: mix(bend.branch.x, bend.pile.x), z: mix(bend.branch.z, bend.pile.z) }
  return { ...p, yaw: mix(bend.branch.yaw, bend.pile.yaw), y: groundHeight(p) + line.lift * Math.sin(Math.PI * t) }
}

function makeHook(m: MeshFactory, parent: TransformNode) {
  const root = new TransformNode('Winch hook', m.scene)
  root.parent = parent
  for (let i = 1; i < hook.points.length; i++) {
    const [x, y] = hook.points[i - 1], [u, v] = hook.points[i]
    const link = m.box((x + u) * half, (y + v) * half, 0, hook.gauge, Math.hypot(u - x, v - y) + hook.gauge * half, hook.gauge, hook.colour, root)
    link.rotation.z = Math.atan2(x - u, v - y)
  }
  batchRigidParts(m, root)
  return root
}

export function pickupWinch(m: MeshFactory, root: TransformNode, body: VehicleBodywork) {
  body.box(w.cradle, fleetPaint.frame)
  for (const sign of [-1, 1]) {
    body.box(w.cheek, fleetPaint.bumper, sign)
    m.cylinder(sign * roller.x, w.eye[1], roller.z, roller.diameter, roller.diameter, roller.height, w.sides, fleetPaint.brightTrim, root)
  }
  const pitch = drum.width / drum.turns
  for (let i = 0; i < drum.turns; i++) {
    const x = (i + half) * pitch - drum.width * half
    m.cylinder(x, drum.center[1], drum.center[2], drum.diameter, drum.diameter, drum.winding, w.sides, line.colour, root).rotation.z = Math.PI * half
  }
  for (const y of roller.levels) {
    m.cylinder(0, y, roller.z, roller.diameter, roller.diameter, roller.width, w.sides, fleetPaint.brightTrim, root).rotation.z = Math.PI * half
  }
  const rig = new TransformNode('Rescue line', m.scene)
  rig.parent = root
  const end = makeHook(m, rig)
  const cable = rope(m, rig, line.colour, line.diameter)
  const eye = new Vector3(...w.eye)
  end.position.copyFrom(eye)
  cable(eye, eye)
  let deployed = false
  return (progress?: number) => {
    if (progress === undefined) {
      if (!deployed) return
      deployed = false
      end.position.copyFrom(eye)
    }
    else {
      deployed = true
      const { x, y, z } = pulledBranch(progress)
      const target = Vector3.TransformCoordinates(new Vector3(x, y + line.grip, z), root.computeWorldMatrix(true).clone().invert())
      const reach = smoothstep(Math.min(progress, 1 - progress) / line.travel)
      Vector3.LerpToRef(eye, target, reach, end.position)
    }
    cable(eye, end.position)
  }
}
