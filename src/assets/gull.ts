import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { batchJoint } from '../animals/joint-batch'
import type { gullAt } from '../gull-flight'
import type { MeshFactory } from '../island-meshes'
import { smoothRange } from '../wildlife-motion'
import { coastalProfile } from './coastal-profiles'
import { gullGeometry as g } from './geometry/gull'
import { gullWings } from './gull-wings'

const detail = 5
const headRings = 16
const smallRings = 8
const beam = 0.045
const step = 0.031
const tuckHeight = 0.189
const tuckReach = 0.14
const tuckPitch = 1.05
const ankle = 0.014
const blinkRate = 1.37
const blinkThreshold = 0.988
const lid = 0.92
const period = 3.14
const scan = 0.84
const breathe = 0.002
const lifePhase = 4.71
const watchHeight = 0.017
const chin = 0.045
const curious = 0.29
const soar = 0.048
const headDown = 0.24
const listen = 0.12
const lean = 0.052
const weight = 0.03
const pivotSpeed = 1.87
const turnSpeed = 0.62
const quickLook = 0.24
const ear = 0.43
const sway = 0.069
const eyeShade = 0.03
const blinkDelay = 0.32

function features(m: MeshFactory, young: boolean) {
  const head = new TransformNode('Gull crown', m.scene)
  const eyes = g.sides.map((side) => {
    const eye = new TransformNode('Gull eyelids', m.scene)
    m.sphere(0, 0, 0, ...g.eyeRim, young ? g.brow : g.lid, eye, false, detail)
    m.sphere(0, 0, 0, ...g.iris, young ? g.primary : g.straw, eye, false, detail)
    m.sphere(0, 0, 0, ...g.pupil, g.eye, eye, false, detail)
    const [x, y, z, w, h, d] = g.glint
    m.sphere(side * x, y, z, w, h, d, g.belly, eye, false, detail)
    batchJoint(m, eye)
    eye.parent = head
    const [sideX, up, forward] = g.eyePivot
    eye.position.set(side * sideX, up, forward)
    eye.rotation.y = -side * ear
    for (const spot of [g.nostril, g.flush]) {
      const [u, v, f, a, b, c] = spot
      m.sphere(u * side, v, f, a, b, c, spot === g.nostril || young ? g.ink : g.mandible, head, false, detail)
    }
    return eye
  })
  coastalProfile(m, head, 'Forehead', young ? g.barred[0] : g.belly, g.crown, headRings)
  coastalProfile(m, head, 'Hooked tip', young ? g.primary : g.straw, g.upper, smallRings)
  coastalProfile(m, head, 'Lower bill', young ? g.ink : g.bill, g.lower, smallRings)
  coastalProfile(m, head, 'Gape', g.ink, g.stripe, smallRings)
  batchJoint(m, head)
  return { head, eyes }
}

function feet(m: MeshFactory, root: TransformNode) {
  const foot = g.leg
  return g.sides.map((side) => {
    const leg = new TransformNode('Gull web and hock', m.scene)
    m.cylinder(...foot.shin, g.feet[0], leg, false).rotation.x = foot.slope
    m.sphere(...foot.heel, g.feet[2], leg, false, detail)
    m.sphere(...foot.drumstick, g.belly, leg, false, detail).rotation.x = foot.bend
    coastalProfile(m, leg, 'Web', g.feet[0], foot.web, smallRings)
    for (const yaw of foot.toes) coastalProfile(m, leg, 'Toe', g.feet[1], foot.toe, smallRings).rotation.y = yaw
    batchJoint(m, leg)
    leg.position.x = side * foot.x
    leg.parent = root
    return { leg, side }
  })
}

type Pose = ReturnType<typeof gullAt> & { pivot?: number, attentive?: number }
export function createGull(m: MeshFactory, index: number) {
  const young = g.young.some((n) => index === n)
  const root = new TransformNode('Harbor gull ' + (index + 1), m.scene)
  root.scaling.setAll(g.scales[index % g.scales.length])
  const body = new TransformNode('Gull breast', m.scene)
  coastalProfile(m, body, 'Keel', young ? g.barred[0] : g.belly, g.breast, headRings)
  coastalProfile(m, body, 'Mantle', young ? g.fleck : g.mantle, g.back)
  coastalProfile(m, body, 'Tail fan', young ? g.barred[2] : g.washed, g.tail)
  batchJoint(m, body)
  body.parent = root
  const spread = gullWings(m, body, young)
  const { head, eyes } = features(m, young)
  head.parent = body
  const legs = feet(m, root)
  const [x, y, z] = g.headPivot
  const offset = index * lifePhase
  return {
    root,
    pose(p: Pose, time = 0) {
      root.position.set(p.x, p.y, p.z)
      root.rotation.y = p.heading
      const t = time + offset, rest = p.fold, interest = p.attentive ?? 0
      const turn = p.pivot ?? 0
      const slow = Math.sin(t * turnSpeed)
      const heft = Math.sin(t * pivotSpeed) * rest
      const stretch = Math.sin(t * period)
      const look = Math.tanh(period * (slow + quickLook * Math.cos(t * period)))
      const blink = smoothRange(blinkThreshold, 1, Math.cos(t * blinkRate + slow + blinkDelay * stretch))
      const dip = smoothRange(quickLook, 1, Math.cos(t * pivotSpeed))
      body.position.y = g.bodyHeight - p.crouch + rest * (stretch * breathe + interest * watchHeight)
      body.rotation.set(p.pitch + rest * (lean * dip - interest * beam), 0, p.bank + weight * heft)
      head.position.set(x, y + interest * watchHeight - p.tuck * soar, z + p.tuck * beam)
      head.rotation.set(chin + rest * (curious * dip - interest * headDown) - p.pitch, rest * scan * look * (1 - interest) - p.bank * listen, sway * heft - p.bank)
      for (const eye of eyes) eye.scaling.y = 1 - lid * blink + eyeShade * interest
      for (const { leg, side } of legs) {
        leg.position.y = p.tuck * tuckHeight + step * turn * Math.max(0, Math.sin(t * period) * side)
        leg.position.z = side * g.leg.offset - tuckReach * p.tuck
        leg.rotation.x = p.tuck * tuckPitch
        leg.rotation.y = side * ankle
      }
      spread(p.flap, p.fold, p.sweep)
    },
  }
}
