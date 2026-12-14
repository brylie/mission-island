import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { loft } from './assets/geometry/boat-loft'
import { lineInHand } from './boat-loft'
import type { Snapshot } from './protocol'

const fade = 0.0025

export function tendingLine(state: Snapshot | undefined, id: number) {
  return lineInHand(state?.rig, id) >= 0
}

export function loftCamera(follow: FreeCamera, target: Vector3, anchor: Vector3) {
  let tending = false, autoFrame = false, composed = 0, linger = 0
  const proscenium = Vector3.Zero(), centre = Vector3.Zero()
  function begin(onLine: boolean) {
    const started = onLine && !tending
    if (started) autoFrame = true
    tending = onLine
    return started
  }
  function release() {
    tending = autoFrame = false
    composed = 0
  }
  function pan(dx: number, dy: number) {
    if (dx || dy) autoFrame = false
  }
  function update(delta: number, release: boolean) {
    // Two actors and both lanterns stay on stage through the last catch.
    // Moving the mouse releases the framing without giving up a rope.
    const show = loft.camera
    if (tending) linger = show.hold
    else linger -= delta
    if (release || Math.abs(anchor.x - loft.x) > show.sideLimit || anchor.z < loft.z - show.back) {
      autoFrame = false
      composed = 0
    }
    composed += (Number(autoFrame && linger > 0) - composed) * (1 - Math.exp(-delta * show.approach))
    if (composed > fade) {
      const eyeX = loft.x + (anchor.x - loft.x) * show.bias
      const cameraZ = loft.z - show.back
      proscenium.set(eyeX, show.height, cameraZ)
      centre.set(loft.x, show.target, loft.z - show.focus)
      Vector3.LerpToRef(follow.position, proscenium, composed, follow.position)
      Vector3.LerpToRef(target, centre, composed, target)
      follow.setTarget(target)
    }
  }
  return { begin, release, pan, update }
}
