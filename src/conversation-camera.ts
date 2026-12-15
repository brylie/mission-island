import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { distance } from './world'
import { visibleArm } from './camera-clearance'
import { groundHeight } from './terrain'

const minGap = 0.41
const reach = 3.2
const radius = 3.87
const height = 1.26
const rise = 0.73
const lead = 0.434
const across = 0.314
const half = 0.5
const headroom = 0.45
const minRoom = 0.8
const sides = [-1, 1]

// A reverse angle from over one shoulder, only while the dialogue is open.
// Leave the orbit controls untouched, including where the next step will go.
export function conversationFrame(camera: FreeCamera, person: TransformNode | undefined, anchor: Vector3, aspect: number, seated: boolean) {
  if (seated || !person?.isEnabled()) return
  const head = person.position
  const gap = distance(head, anchor)
  if (gap < minGap || gap > reach) return
  const centre = Vector3.Lerp(anchor, head, half)
  centre.y += height
  const dx = (head.x - anchor.x) / gap, dz = (head.z - anchor.z) / gap
  for (const sign of sides) {
    const x = dx * lead + dz * sign, z = dz * lead - dx * sign
    const lens = new Vector3(centre.x - x * radius, centre.y + rise, centre.z - z * radius)
    if (visibleArm(centre, lens) < minRoom || lens.y < groundHeight(lens) + headroom) continue
    const clear = visibleArm(centre, lens)
    Vector3.LerpToRef(centre, lens, clear, camera.position)
    const offset = across * aspect * radius * half * clear
    camera.setTarget(centre.addInPlaceFromFloats(z * offset, 0, -x * offset))
    return
  }
}
