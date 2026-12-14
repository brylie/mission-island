import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { cartPose } from './goldfinch'
import { goldfinch as g } from './assets/geometry/goldfinch'
import { offset, type Pose } from './world'
import { groundHeight } from './terrain'
import { loft } from './assets/geometry/boat-loft'
import { lineInHand } from './boat-loft'
import type { Snapshot } from './protocol'

const fade = 0.0025

export function tendingLine(state: Snapshot | undefined, id: number) {
  if (state?.handcart?.grips.includes(id) && state.greenLife?.song) return cartPose(state.greenLife.song)
  return lineInHand(state?.rig, id) >= 0
}

export function loftCamera(follow: FreeCamera, target: Vector3, anchor: Vector3) {
  let tending = false, autoFrame = false, composed = 0, linger = 0
  const proscenium = Vector3.Zero(), centre = Vector3.Zero()
  let cart: Pose | undefined
  function begin(onLine: boolean | Pose) {
    const started = Boolean(onLine) && !tending
    if (typeof onLine === 'object') cart = onLine
    else if (onLine) cart = undefined
    if (started) autoFrame = true
    tending = Boolean(onLine)
    return started
  }
  function release() {
    tending = autoFrame = false
    composed = 0
    cart = undefined
  }
  function pan(dx: number, dy: number) {
    if (dx || dy) autoFrame = false
  }
  function update(delta: number, release: boolean) {
    // Two actors and both lanterns stay on stage through the last catch.
    // Moving the mouse releases the framing without giving up a rope.
    const show = loft.camera
    if (tending) linger = cart ? g.camera.hold : show.hold
    else linger -= delta
    if (release || (!cart && (Math.abs(anchor.x - loft.x) > show.sideLimit || anchor.z < loft.z - show.back))) {
      autoFrame = false
      composed = 0
    }
    composed += (Number(autoFrame && linger > 0) - composed) * (1 - Math.exp(-delta * show.approach))
    if (composed > fade) {
      if (cart) {
        const eye = offset(cart, 0, -g.camera.back)
        const look = offset(cart, 0, g.camera.ahead)
        const h = groundHeight(cart)
        proscenium.set(eye.x, h + g.camera.height, eye.z)
        centre.set(look.x, h + g.camera.eye, look.z)
      }
      else {
        const eyeX = loft.x + (anchor.x - loft.x) * show.bias
        const cameraZ = loft.z - show.back
        proscenium.set(eyeX, show.height, cameraZ)
        centre.set(loft.x, show.target, loft.z - show.focus)
      }
      Vector3.LerpToRef(follow.position, proscenium, composed, follow.position)
      Vector3.LerpToRef(target, centre, composed, target)
      follow.setTarget(target)
    }
  }
  return { begin, release, pan, update }
}
