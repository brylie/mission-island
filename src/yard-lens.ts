import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Camera } from '@babylonjs/core/Cameras/camera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Scene } from '@babylonjs/core/scene'
import type { Design } from './yard'
import { yardCentre } from './yard'
import { yard } from './assets/geometry/yard'

const half = 0.5
const plunge = 0.925
const slope = Math.sqrt(1 - plunge * plunge)
const clearance = 1.65
const eye = 16
const ear = 2.35
const table = new Vector3(yardCentre.x, ear, yardCentre.z - ear * slope)
const lift = 0.41
const closeSpan = 1.46
export const flowerLayer = 0x04000000
const macroDepth = 1.12
const closeLift = 0.67
const closeEye = 4.7
const petalAngle = 0.534
const petalSlope = Math.sqrt(1 - petalAngle * petalAngle)
const near = 0.135

// The same orthographic projection drives the live island, pointer and
// layout guides. Allow space for both the drawer and the lower controls.
export function yardLens(scene: Scene, canvas: HTMLCanvasElement, people: { root: TransformNode }[]) {
  const camera = new FreeCamera('Over the garden', Vector3.Zero(), scene)
  // A crewmate can stand between the lens and a new bloom. Leave actors
  // visible in the layout view and in the other player's camera.
  const whole = camera.layerMask
  camera.minZ = near
  camera.mode = Camera.ORTHOGRAPHIC_CAMERA
  let surface: HTMLElement | undefined
  let scale = 1, cx = 0, cy = 0
  let size = ''
  let focus: Design | undefined
  function frame(normal: Camera) {
    if (!surface) return normal
    const rect = surface.getBoundingClientRect()
    const base = canvas.getBoundingClientRect()
    const signature = [rect.x, rect.y, rect.width, rect.height, base.x, base.y, base.width, base.height, focus?.x, focus?.z, focus?.heading].join('/')
    if (size !== signature) {
      size = signature
      scale = Math.max(1, Math.min(rect.width / (yard.unit * yard.columns + clearance), rect.height / (yard.unit * yard.rows * plunge + clearance)))
      if (focus) scale = Math.max(1, Math.min(rect.width, rect.height) / closeSpan)
      cx = rect.x + rect.width * half
      const down = focus ? petalAngle : plunge
      const retreat = focus ? petalSlope : slope
      cy = rect.y + rect.height * half + (focus ? closeLift * retreat : lift) * scale
      // Frame in barrel coordinates. Turning it never swaps left and right.
      const offset = (base.x + base.width * half - cx) / scale
      const along = (cy - base.y - base.height * half) / (scale * down)
      const yaw = focus?.heading ?? 0
      const sin = Math.sin(yaw), cos = Math.cos(yaw)
      const x = (focus ?? yardCentre).x + offset * cos + along * sin
      const z = (focus ?? yardCentre).z - offset * sin + along * cos
      camera.orthoRight = base.width * half / scale
      camera.orthoLeft = -camera.orthoRight
      camera.orthoTop = base.height * half / scale
      camera.orthoBottom = -camera.orthoTop
      const y = focus ? closeEye : eye
      camera.minZ = focus ? Math.max(near, y - along * retreat - macroDepth) : near
      camera.position.set(x - sin * y * retreat, y * down, z - cos * y * retreat)
      camera.setTarget(new Vector3(x, 0, z))
      surface.style.setProperty('--pitch', yard.unit * scale + 'px')
      surface.style.setProperty('--rise', yard.unit * scale * plunge + 'px')
      surface.style.setProperty('--bias', lift * scale + 'px')
    }
    scene.activeCamera = camera
    return camera
  }
  return {
    frame,
    listener: (view: Camera) => view === camera ? table : view.position,
    zoom(point?: Design) {
      if (point && !focus) {
        for (const { root } of people) for (const mesh of root.getChildMeshes()) mesh.layerMask &= ~flowerLayer
      }
      camera.layerMask = point ? flowerLayer : whole
      focus = point
    },
    open(element?: HTMLElement) { surface = element },
    point(x: number, y: number) {
      return { x: yardCentre.x + (x - cx) / scale, z: yardCentre.z + (cy - y) / (scale * plunge) }
    },
  }
}
