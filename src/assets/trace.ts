import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { rope } from './boat-loft'
import { organKit as k } from './geometry/goldfinch'

// A hanging tail and a little whipping beyond the fist keep the end
// legible when the taut part of the trace points away from the camera.
export function haulingLine(m: MeshFactory, dye: string) {
  const parent = new TransformNode('Load line', m.scene)
  const draw = rope(m, parent, dye, k.rope)
  const tail = rope(m, parent, dye, k.rope)
  const w = k.whipping
  const knot = m.sphere(0, 0, 0, ...w.knot, w.thread, parent, false)
  const end = new Vector3()
  return (anchor: Vector3, hand?: Vector3) => {
    parent.setEnabled(Boolean(hand))
    if (!hand) return
    draw(anchor, hand)
    hand.subtractToRef(anchor, end)
    end.y = 0
    end.normalize().scaleInPlace(w.lean).addInPlace(hand)
    end.y -= w.bottom
    tail(hand, end)
    Vector3.LerpToRef(hand, end, w.drop / w.bottom, knot.position)
  }
}
