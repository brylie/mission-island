import { pagePull } from '../post-perches'
import { stationers } from './geometry/stationers'
import { stepS } from '../habitat/habitat-state'
import { billReach, callGape, trillGape } from '../bird-phrase'
import { boughKit } from './bough-kit'
import type { MeshFactory } from '../island-meshes'
import type { TreeBird } from '../simulation/tree-birds'
import { woodland } from '../worlds/starter/layout/wildlife'
import { smoothstep } from '../math/smoothstep'

const { birds: b } = woodland
const blinkRate = 1.77
const lid = 0.99
const cover = 0.93
const perchTail = 0.066
const rise = 0.091
const breathe = 0.61
const peck = 19.5
const half = 0.5
const swivel = 0.72
const croon = 0.17
const opening = 0.24
const pull = 0.004
const lift = 1.24
const glance = 1.97
const inspect = 0.059
const burst = 3.2
const fold = 0.68
const blink = 0.042
const caution = 0.18
const wingTip = 0.16
const tucked = 0.72
const stride = 0.016
const intoBark = 3
const flightPlane = -0.07

function movement(activity: string, time: number, climbs: boolean, flight: number, age: number) {
  const drilling = activity === 'probing'
  const tuckedUp = activity === 'sheltering'
  const calling = activity === 'calling'
  const tap = drilling ? billReach(age) : 0
  const gaze = smoothstep(Math.min(1, Math.max(0, half + Math.sin(time * swivel) * lift))) - half
  const around = Math.cos(time * glance)
  const glanceAt = calling ? croon : swivel
  const tilt = drilling ? 0 : (glanceAt * gaze + around * inspect) * (1 - flight)
  const openingNow = calling ? callGape(age) : activity === 'trilling' ? trillGape(age) : 0
  const nod = climbs ? -opening + tap * opening : around * inspect - opening * Number(calling)
  const pitch = tuckedUp ? caution : nod
  const eyelid = Math.max(0, (Math.sin(time * blinkRate) - lid) / (1 - lid))
  const closed = tuckedUp ? tucked : eyelid
  return { tap, tilt, pitch, closed, openingNow, tuckedUp }
}

const gather = 1.05
const pullStem = 4.8
const gatherAngle = 0.84
const restCrest = -0.41

export function birdModel(m: MeshFactory, species: TreeBird | 'crested-tit', inky = false) {
  const climbs = species === 'woodpecker'
  const small = species === 'crested-tit'
  const { root, b: shape, body, node, eyes, bill, toes, tail, flap, badge } = boughKit(m, climbs, small, inky)
  let flight = 0, phrase = -1, began = 0, unfolded = 0
  function pose(activity: string, time: number, mix: number, _speed?: number, detail?: { tuft?: boolean, spread?: number, phrase?: number, lean?: number }) {
    flight += (Number(activity === 'flying') - flight) * mix
    if (phrase !== detail?.phrase) {
      phrase = detail?.phrase ?? -1
      began = time
    }
    const age = Math.max(0, phrase + Math.min(stepS, time - began))
    const f = detail ? (detail.spread ?? 0) : (flight < stride ? 0 : flight)
    unfolded += (f - unfolded) * mix
    const airborne = unfolded < pull ? 0 : unfolded
    root.rotation.x += ((detail?.lean ?? 0) - root.rotation.x) * mix
    const land = 1 - airborne
    const { tap, tilt, pitch, closed, openingNow, tuckedUp } = movement(activity, time, climbs, airborne, age)
    const feather = Math.sin(time * b.beat)
    const sway = Math.sin(time * swivel)
    const still = climbs ? 0 : Math.sin(time) * blink
    body.rotation.x = (shape.bank + still) * land + (flightPlane + feather * stride) * airborne
    const picking = activity === 'gathering'
    const down = picking ? smoothstep(half + half * Math.cos(time * pullStem)) * gather : 0
    const { nose } = stationers
    const tug = activity === 'reading' ? 1 - smoothstep(Math.abs(pagePull - age) / nose.lean) : 0
    body.rotation.x += down * gatherAngle + tug * nose.tilt
    const breath = sway * breathe - Number(tuckedUp) * intoBark
    body.position.set(0, shape.torso[1] + breath, shape.torso[2])
    const [, height, length] = shape.head
    const chin = climbs ? (tap - 1) * peck * land : 0
    const angle = body.rotation.x
    const c = Math.cos(angle), s = Math.sin(angle)
    node.position.set(0, body.position.y + c * height - s * length, body.position.z + s * height + c * length + chin)
    node.rotation.set(pitch * land * (1 - tug) + down + tug * nose.lower, tilt * (1 - down) * (1 - tug), still * land)
    if (badge) {
      badge.crest.rotation.x = (activity === 'alert' ? caution : restCrest) + sway * blink + airborne * restCrest
      badge.bundle.setEnabled(Boolean(detail?.tuft))
    }
    for (const eye of eyes) eye.scaling.y = 1 - cover * closed
    bill.rotation.x = openingNow * b.gape
    tail.rotation.x = (shape.tail[3] + (climbs ? 0 : aroundTail(time))) * land + airborne * (rise + wingTip * feather)
    const back = Math.max(0, Math.min(1, airborne / fold))
    toes.rotation.x = back * shape.tuck[0]
    toes.position.y = back * shape.tuck[1]
    toes.position.z = back * shape.tuck[2]
    const carry = Math.cos(time * burst)
    const sweptBack = (1 + carry) * wingTip
    flap(feather * b.wing, land, sweptBack)
  }
  return { root, pose }
}

const aroundTail = (time: number) => Math.sin(time * lift) * perchTail
