import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { batchJoint } from '../animals/joint-batch'
import type { MeshFactory } from '../island-meshes'
import { coastalProfile } from './coastal-profiles'
import { stationers } from './geometry/stationers'
import { millTit as plumage } from './geometry/mill-tit'
import { barkDrummer, railJay } from './geometry/woodland-birds'
import { chiselWing, oakWing } from './geometry/coverts'
import { foldingWings } from './gull-wings'
import { fullTurnRadians } from '../math/angles'

const millTit = { ...railJay, ...plumage, wing: { ...oakWing, ...plumage.wing } }
type Bird = typeof barkDrummer | typeof railJay | typeof millTit
const sides = [-1, 1]
const rings = 10
const folds = 6
const channels = 4
const white = '#ffffff'
const under = -0.52
const cap = 0.63
const collar = 0.19
const wash = 0.86
const scale = 0.5
const brown = 1
const bone = 2
const red = 3
const stripe = 4
const throat = 0.61
const cheeks = 0.66
const cheekSlope = 0.82
const moustache = 8
const vent = -35
const waist = -18
const nape = -23
const rump = -58
const dotBand = 8
const railway = 3
const mark = 0.32
const crossed = -0.23
const front = 4.26
const shoulder = 3.75
const wingFleck = 0.116
const pale = 0.8
const blueFrom = 2
const blueTo = 10
const barWidth = 0.34
const farEnd = 15
const panel = 12
const marginChannel = 11
const rearToe = 2

// A mantle and bib on the same closed, lit form. The crown lines and
// spotted wing tips travel with the skin instead of hovering over it.
function crestInk(u: number, z: number, threshold: number, i: number) {
  if (u < -throat || (Math.abs(u + collar) < collar && z < nape)) return red
  return u > threshold ? (i % railway === 0 ? bone : stripe) : 0
}

function markings(b: Bird, skull: boolean, z: number, threshold: number, u: number, i: number) {
  const spotted = b === barkDrummer
  if (skull) {
    if (b === millTit) return crestInk(u, z, threshold, i)
    if (!spotted) {
      if (u < -throat) return stripe
      if (u > cap && z > nape && i % railway === 0) return red
      return u > threshold ? bone : brown
    }
    if (u > collar && z < nape) return bone
    if (u > threshold && z < -nape) return brown
    if (Math.abs(u + cheeks - z * cheekSlope / moustache) < collar && z < moustache) return red
    return 0
  }
  return mantle(spotted, z, threshold, u)
}

function mantle(spotted: boolean, z: number, threshold: number, u: number) {
  if (spotted && z < waist && u < 0) return z < vent ? stripe : red
  if (!spotted && z < rump && u >= threshold) return stripe
  if (u > threshold) return brown
  return z > 0 && u < under ? bone : 0
}

function profile(m: MeshFactory, parent: TransformNode, b: Bird, skull: boolean) {
  const rows = skull ? b.skull : b.body
  const mesh = coastalProfile(m, parent, skull ? 'Mask' : 'Breast', white, rows.map(([z, y, w, h]) => [z, y, w, h]), b.rimSegments)
  const palette = (skull ? b.face : b.shell).map((tone) => Color3.FromHexString(tone))
  const colors = []
  for (const [z, , , , threshold] of rows) {
    for (let i = 0; i < b.rimSegments; i++) {
      const value = Math.sin(i / b.rimSegments * fullTurnRadians)
      const ink = palette[markings(b, skull, z, threshold, value, i)]
      const tone = wash + (1 - wash) * scale * (1 + value)
      colors.push(ink.r * tone, ink.g * tone, ink.b * tone, 1)
    }
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colors, false, channels)
}

function spots(row: number, along: number, _around: number, shade: number) {
  if (row < dotBand) {
    const shape = Math.hypot((row - front) / shoulder, (along - row * wingFleck + barWidth) / pale)
    return shape <= 1 ? bone : shade
  }
  const interrupted = row % railway === 0 && Math.abs(along - wingFleck) < mark
  return interrupted || (row % railway === 1 && along < under) ? bone : shade
}

function bars(row: number, along: number, _around: number, shade: number) {
  if (row >= blueFrom && row <= blueTo && along > under && along < barWidth) return oakWing.wings[row][marginChannel]
  if (row >= panel && row <= farEnd && along > crossed && along < barWidth) return red
  return shade
}

const lid = 2.67
const beakBase = 30
const shine = 3.4
const lens = 2

function mask(m: MeshFactory, b: Bird, inky: boolean) {
  const node = new TransformNode('Crown', m.scene)
  const bill = new TransformNode('Lower mandible', m.scene)
  const eyes = sides.map((sign) => {
    const eye = new TransformNode('Lids', m.scene)
    const [x, y, z] = b.pupilPoint
    m.sphere(0, 0, 0, b.irisWidth[0], b.irisWidth[1], b.irisWidth[2], b.iris, eye, false, folds)
    m.sphere(sign * lid, 0, lens, b.pupil[0], b.pupil[1], b.pupil[2], b.ink, eye, false, folds)
    m.sphere(sign * (lid + shine), lens, shine, ...b.catchLight, b.snow, eye, false, folds)
    batchJoint(m, eye)
    eye.position.set(x * sign, y, z)
    eye.parent = node
    const [a, h, k] = b.stripeAt
    const [w, depth, span] = b.stripeSize
    m.sphere(a * sign, h, k, w, depth, span, b.stripe, node, false, folds).rotation.x = b.stripeAngle
    return eye
  })
  coastalProfile(m, node, 'Upper mandible', b.bill, b.upper, rings)
  coastalProfile(m, bill, 'Lower mandible', b.claw, b.lower, rings)
  bill.position.set(0, -lens, beakBase)
  bill.parent = node
  if (inky) {
    const { at, size, angle, warm } = stationers.nose
    m.sphere(...at, ...size, warm, node, false, rings).rotation.x = angle
  }
  batchJoint(m, node)
  profile(m, node, b, true)
  return { node, eyes, bill }
}

const toesApart = 0.29
const spread = 0.33
const flex = 0.47

function feet(m: MeshFactory, b: Bird) {
  const pair = new TransformNode('Ankles', m.scene)
  for (const side of sides) {
    const x = b.toe[0] * side
    const [, y, z, w, d, h] = b.shank
    const [, f, g, a, r, c] = b.leg
    m.cylinder(x, y, z, w, d, h, rings, b.legs, pair, false).rotation.x = b.ankle
    m.sphere(x, f, g, a, r, c, b.bib, pair, false, folds).rotation.x = b.ankle
    for (const s of [...b.nails, rearToe]) {
      const toe = coastalProfile(m, pair, 'Grip', b.claw, b.nail, folds)
      toe.position.x = x
      if (b === barkDrummer) {
        toe.rotation.x = (s < 1 ? -1 : 1) * Math.PI * scale
        toe.rotation.y = Math.PI
        toe.rotation.z = (s % rearToe ? 1 : -1) * spread
      }
      else toe.rotation.y = s === rearToe ? Math.PI + side * flex : s * toesApart
    }
  }
  batchJoint(m, pair)
  return pair
}

const fan = 0.135
const mm = 0.001

const crestAngle = 0.79
const tilt = 0.37
const featherScale = 0.76
const spring = 0.23
const tuft = 6

function crown(m: MeshFactory, parent: TransformNode) {
  const b = millTit
  const crest = new TransformNode('Speckled comb', m.scene)
  const bundle = new TransformNode('A beakful of moss', m.scene)
  for (const [x, y, z, size] of b.crest.rows) {
    for (const side of x ? sides : [0]) {
      const quill = coastalProfile(m, crest, 'Speckled feather', b.face[3], b.crest.quill, folds)
      quill.position.set(x * side, 0, z)
      quill.rotation.x = crestAngle + size * tilt
      quill.rotation.y = side * spring
      quill.scaling.z = size
      const spot = coastalProfile(m, crest, 'Pale fringe', b.face[0], b.crest.quill, folds)
      spot.rotation.copyFrom(quill.rotation)
      spot.position.set(x * side + side, (y - beakBase) * scale, z)
      spot.scaling.set(1, 1, size * featherScale)
    }
  }
  batchJoint(m, crest)
  crest.position.y = beakBase
  crest.parent = parent
  for (const [i, angle] of b.bundle.fan.entries()) {
    const moss = coastalProfile(m, bundle, 'Moss tuft', b.bundle.shade[i], b.bundle.fibres, tuft)
    moss.rotation.y = angle
  }
  batchJoint(m, bundle)
  bundle.position.set(...b.bundle.point)
  bundle.parent = parent
  return { crest, bundle }
}

export function boughKit(m: MeshFactory, climbs: boolean, small: boolean, inky = false) {
  const b = climbs ? barkDrummer : small ? millTit : railJay
  const root = new TransformNode(b.name, m.scene)
  const body = new TransformNode('Mantle', m.scene)
  const head = mask(m, b, inky)
  const toes = feet(m, b)
  const tail = new TransformNode('Steering feathers', m.scene)
  const [z, y, length, pitch] = b.tail
  for (const side of b.nails) {
    const quill = coastalProfile(m, tail, 'Stiff quill', side ? b.quill : b.stripe, b.quills, rings)
    quill.rotation.y = side * fan
    quill.position.x = side * shine
    quill.scaling.z = length
  }
  batchJoint(m, tail)
  tail.position.set(0, y, z)
  tail.rotation.x = pitch
  tail.parent = body
  profile(m, body, b, false)
  const flap = foldingWings(m, body, climbs ? chiselWing : small ? millTit.wing : oakWing, false, climbs ? spots : small ? undefined : bars)
  const badge = small ? crown(m, head.node) : undefined
  root.scaling.setAll(small ? millTit.scale : mm)
  body.parent = toes.parent = head.node.parent = root
  return { b, root, body, tail, ...head, toes, flap, badge }
}
