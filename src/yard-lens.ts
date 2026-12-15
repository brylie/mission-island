import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Camera } from '@babylonjs/core/Cameras/camera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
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

// The same orthographic projection drives the live island, pointer and
// layout guides. Allow space for both the drawer and the lower controls.
export function yardLens(scene: Scene, canvas: HTMLCanvasElement) {
  const camera = new FreeCamera('Over the garden', Vector3.Zero(), scene)
  camera.mode = Camera.ORTHOGRAPHIC_CAMERA
  let surface: HTMLElement | undefined
  let scale = 1, cx = 0, cy = 0
  let size = ''
  function frame(normal: Camera) {
    if (!surface) return normal
    const rect = surface.getBoundingClientRect()
    const base = canvas.getBoundingClientRect()
    const signature = [rect.x, rect.y, rect.width, rect.height, base.x, base.y, base.width, base.height].join('/')
    if (size !== signature) {
      size = signature
      scale = Math.max(1, Math.min(rect.width / (yard.unit * yard.columns + clearance), rect.height / (yard.unit * yard.rows * plunge + clearance)))
      cx = rect.x + rect.width * half
      cy = rect.y + rect.height * half + lift * scale
      const x = yardCentre.x + (base.x + base.width * half - cx) / scale
      const z = yardCentre.z + (cy - base.y - base.height * half) / (scale * plunge)
      camera.orthoRight = base.width * half / scale
      camera.orthoLeft = -camera.orthoRight
      camera.orthoTop = base.height * half / scale
      camera.orthoBottom = -camera.orthoTop
      camera.position.set(x, eye * plunge, z - eye * slope)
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
    open(element?: HTMLElement) { surface = element },
    point(x: number, y: number) {
      return { x: yardCentre.x + (x - cx) / scale, z: yardCentre.z + (cy - y) / (scale * plunge) }
    },
  }
}
