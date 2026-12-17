import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { skull } from './geometry/crew-scalp.ts'
import { fitting } from './geometry/face-features.ts'

const chin = skull[0][0], crown = skull.at(-1)![0], half = 0.5
const center = new Vector3(), axis = new Vector3()
const { close, distant } = fitting.optical

// Project a camera-facing ruler of the same height as the skull. Using
// its real scale and center depth keeps a nod or turn from changing weight.
export function headPixels(head: TransformNode) {
  const scene = head.getScene(), camera = scene.activeCamera
  if (!camera) return 0
  const world = head.getWorldMatrix()
  Vector3.TransformNormalFromFloatsToRef(0, crown - chin, 0, world, axis)
  Vector3.TransformCoordinatesFromFloatsToRef(0, (crown + chin) * half, 0, world, center)
  Vector3.TransformCoordinatesToRef(center, scene.getViewMatrix(), center)
  const projection = scene.getProjectionMatrix().m
  const w = projection[11] * center.z + projection[15]
  const height = scene.getEngine().getRenderHeight() * camera.viewport.height
  return w > 0 ? axis.length() * Math.abs(projection[5]) * half * height / w : 0
}

export function opticalWeight(pixels: number) {
  if (pixels <= 0 || pixels >= close) return 0
  const t = Math.min(1, (close - pixels) / (close - distant))
  return t * t
}
