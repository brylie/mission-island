import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { distance } from './world.ts'
import { visibleArm } from './camera-clearance.ts'
import { groundHeight } from './terrain.ts'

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

// The conversation card occupies the rightmost 40% above this CSS breakpoint.
const cardBreakpoint = 740
const minimumHeight = 510
const minimumAspect = 1.16
const lowerAim = 0.19
const maximumSlope = 0.32
const lensHeight = 1.60
const chestHeight = 1.355
const minimumDistance = 1.94
const minimumSpacing = 0.74
const frameSpan = 0.34
const turn = 0.67

// Viewed from the speaker, the lens is partway round towards the listener.
// Solve for the distance that puts the nearer face a third of a screen away.
// At close range keep enough room above the listener's head.
export function conversationFit(gap: number, aspect: number, fov: number) {
  const horizontal = Math.tan(fov * half) / half * aspect
  const spread = horizontal * frameSpan
  const along = Math.cos(turn), sideways = Math.sin(turn)
  const range = Math.max(minimumDistance, gap * (along + sideways / spread))
  const separation = gap * sideways / (range - gap * along)
  return { range, along, sideways, separation, spread }
}

function mediumShot(camera: FreeCamera, person: Vector3, anchor: Vector3, aspect: number, gap: number, dx: number, dz: number) {
  const canvas = camera.getEngine().getRenderingCanvas()
  if (!canvas || canvas.clientWidth < cardBreakpoint || canvas.clientHeight < minimumHeight || aspect < minimumAspect) return false
  if (gap < minimumSpacing || Math.abs(anchor.y - person.y) > maximumSlope) return false
  const { range, along, sideways, separation, spread } = conversationFit(gap, aspect, camera.fov)
  if (range > radius) return false
  const speaker = person.add(new Vector3(0, chestHeight, 0))
  const listener = anchor.add(new Vector3(0, chestHeight, 0))
  for (const sign of sides) {
    const x = dx * along + dz * sign * sideways, z = dz * along - dx * sign * sideways
    const lens = new Vector3(person.x - x * range, (person.y + anchor.y) * half + lensHeight, person.z - z * range)
    if (lens.y < groundHeight(lens) + headroom || visibleArm(lens, speaker) < 1 || visibleArm(lens, listener) < 1) continue
    // On the reverse side the speaker is on the left. Keep the card on the right.
    const pan = (Math.atan(spread) + sign * Math.atan(separation)) * half
    const offset = range * Math.tan(pan)
    camera.position.copyFrom(lens)
    camera.setTarget(speaker.addInPlaceFromFloats(z * offset, 0, -x * offset))
    return true
  }
  return false
}

// A reverse angle from over one shoulder, only while the dialogue is open.
// Leave the orbit controls untouched, including where the next step will go.
export function conversationFrame(camera: FreeCamera, person: TransformNode | undefined, anchor: Vector3, aspect: number, seated: boolean) {
  if (seated || !person?.isEnabled()) return
  const head = person.position
  const gap = distance(head, anchor)
  if (gap < minGap || gap > reach) return
  const width = camera.getEngine().getRenderingCanvas()?.clientWidth
  const bottomCard = width && width < cardBreakpoint
  const centre = Vector3.Lerp(anchor, head, half)
  centre.y += height
  const dx = (head.x - anchor.x) / gap, dz = (head.z - anchor.z) / gap
  if (mediumShot(camera, head, anchor, aspect, gap, dx, dz)) return
  for (const sign of sides) {
    const x = dx * lead + dz * sign, z = dz * lead - dx * sign
    const lens = new Vector3(centre.x - x * radius, centre.y + rise, centre.z - z * radius)
    const clear = visibleArm(centre, lens)
    if (clear < minRoom || lens.y < groundHeight(lens) + headroom) continue
    Vector3.LerpToRef(centre, lens, clear, camera.position)
    // With a bottom sheet, centre the two people above it instead of leaving space on the right.
    const offset = bottomCard ? 0 : across * aspect * radius * half * clear
    const drop = bottomCard ? lowerAim * radius * clear : 0
    camera.setTarget(centre.addInPlaceFromFloats(z * offset, -drop, -x * offset))
    return
  }
}
