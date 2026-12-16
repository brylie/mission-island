import { PointLight } from '@babylonjs/core/Lights/pointLight'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { nightLighting } from '../weather'
import { campArt as g } from './geometry/bivouac'
import { platforms, walks } from './geometry/curiosity'
import { both, half, type Kit, type Move, type Props } from './walk-kit'

const c = platforms.camp
const span = c.right - c.left

function floor({ ink, ground }: Kit) {
  const size = span / g.slats
  const depth = c.side + c.side
  for (let k = 0; k < g.slats; k++) {
    const x = c.left + (k + half) * size
    ink.box([x, -g.runner * half, 0], [size - g.space, g.runner, depth], g.cedar[k % g.cedar.length])
    for (const sign of both) ink.pad([x, 0, sign * (c.side - g.lap)], g.pins, g.black)
  }
  ink.box([(c.right + c.porch) * half, -c.drop - g.joint, 0], [c.porch - c.right, g.joint + g.joint, depth], g.cut)
  for (const side of both) {
    const x = side * c.right
    ink.box([x, -g.lap, 0], [g.beam, g.lap, depth], g.frame)
    for (const z of [-c.side, 0, c.side]) {
      const foot = ground(x, z) - g.lap
      ink.line([x, foot, z], [x, -g.runner, z], g.ridge, g.frame)
    }
  }
}

function frame(p: Props) {
  const length = span + g.front + g.lap
  const step = length / g.battens
  const panel = c.eaves / g.back
  for (let i = 0; i < g.back; i++) {
    const y = (i + half) * panel
    p.box([c.left, y, 0], [c.wall, panel - g.space, c.side + c.side], g.cedar[i % g.cedar.length])
    for (const side of both) {
      p.box([0, y, side * c.side], [span, panel - g.space, c.wall], g.clapboard[i % g.clapboard.length])
    }
  }
  for (const side of both) {
    const z = side * (c.side + g.eave)
    for (let k = 0; k < g.battens; k++) {
      const x = c.left - g.lap + step * (k + half)
      p.beam([x, c.peak, 0], [x, c.eaves, z], step, g.skin, k % g.rafters ? g.tin : g.tarnish)
      const u = x - step * half
      p.beam([u, c.peak + g.seam, 0], [u, c.eaves + g.seam, z], g.seam, g.seam, g.fold)
    }
    for (let i = 0; i <= g.rafters; i++) {
      const x = c.left + i * span / g.rafters
      p.box([x, c.eaves * half, side * c.side], [g.posts, c.eaves, g.posts], g.frame)
      p.beam([x, c.peak - g.trim, 0], [x, c.eaves - g.trim, z], g.beam, g.beam, g.frame)
    }
    const edge = c.right + g.front
    p.beam([edge, c.peak, 0], [edge, c.eaves, z], g.skin, g.lap, g.cream)
    p.beam([c.right, c.eaves - g.drop, side * c.side], [c.right, c.eaves, side * g.centre], g.beam, g.trim, g.frame)
    p.beam([c.right, c.eaves, 0], [c.right, c.peak - g.trim, side * g.trim], g.beam, g.trim, g.frame)
  }
  p.beam([c.left - g.lap, c.peak, 0], [c.right + g.front, c.peak, 0], g.beam, g.beam, g.fold)
  p.box([c.right, c.eaves, 0], [g.posts, g.posts, c.side + c.side], g.frame)
  const x = c.right + g.trim, y = c.eaves + g.trim
  p.line([x, y, 0], [x + g.seam, y, 0], g.emblem, g.orange)
  for (let i = 0; i < g.rays; i++) {
    const t = (i + half) * Math.PI / g.rays, dy = Math.sin(t), dz = Math.cos(t)
    p.line([x, y + g.sunrise * dy, g.sunrise * dz], [x, y + g.fixture * dy, g.fixture * dz], g.line, g.cream)
  }
}

function blankets(p: Props) {
  const { x, z, w, h, d } = c.bed
  for (const [k, sign] of both.entries()) {
    const [ground, stripe, gold] = g.colours[k]
    const v = sign * z
    p.box([x, h * half, v], [w, h, d], ground)
    p.pad([x - g.head, h, v], g.pillow, g.cream)
    p.box([x + g.stripe, h, v], [g.throw, g.top, d], stripe)
    for (let i = 0; i < g.folds; i++) {
      p.box([x - g.stripe + i * g.seamAt, h + g.top * half, v], [g.hem, g.space, d], i % both.length ? ground : gold)
    }
    p.line([x + g.head, h + g.roll, v - d * half], [x + g.head, h + g.roll, v + d * half], g.roll, ground)
    for (const side of both) p.line([x + g.head, h + g.roll, v + side * g.stripe], [x + g.head, h + g.roll, v + side * g.seamAt], g.trim, g.rope)
  }
}

function comforts(p: Props) {
  const [a, b, d] = g.shelf
  p.box(g.shelf, g.case, g.lining)
  for (const sign of both) p.box([a + sign * g.key, b, d], g.strap, g.frame)
  p.box([a + g.case[0] * half, b + g.trim, d], [g.clasp, g.trim, g.joint], g.orange)
  const [u, h, v] = g.book
  p.box(g.book, g.size, g.cream)
  for (const sign of both) p.box([u, h + sign * g.toe, v], g.pages, g.cover)
  p.box([u, h, v + g.sign], g.binding, g.frame)
  p.box([u, h + g.clasp, v], g.label, g.cream)
  p.box([u, h + g.seam, v], g.card, g.lining)
  const [x, z] = g.stump
  const y = g.bench
  p.rod([[x, 0, z, g.flat], [x, y, z, g.base]], g.frame, g.cut)
  p.line([x, y, z], [x, y + g.space, z], g.base, g.rope)
  p.line([x - g.trim, y, z], [x - g.trim, y + g.flask, z], g.string, g.enamel)
  p.line([x - g.trim, y + g.flask, z], [x - g.trim, y + g.fixture, z], g.hook, g.black)
  for (const side of both) {
    const a = x + g.joint, b = z + side * g.trim
    p.line([a, y, b], [a, y + g.trim, b], g.cup, side > 0 ? g.kettle : g.cream)
    p.ring([a, y + g.trim, b], g.cup, g.rim, g.black, true)
    p.ring([a + g.cup, y + g.hook, b], g.hook, g.rim, g.black)
    p.pad([a, y + g.trim, b], [g.hook, g.rim, g.hook], g.frame)
  }
}

function painting(p: Props) {
  const b = g.mural, x = c.left + b.inset
  p.box([x, b.y, 0], [b.side, b.h + b.track, b.w + b.track], g.frame)
  p.box([x + b.side, b.y, 0], [b.side, b.h, b.w], b.paper)
  p.pad([x + b.dab, b.y + b.track, -b.w * g.sign], b.sun, g.orange)
  const plane = x + b.track
  const bottom = b.y - b.h * half
  for (let i = 1; i < b.ridges.length; i++) {
    const [z, y] = b.ridges[i - 1], [u, v] = b.ridges[i]
    p.face([plane, bottom, z], [plane, bottom, u], [plane, b.y + v, u], [plane, b.y + y, z], b.sky)
  }
  for (const [z, y, size] of b.birds) {
    for (const sign of both) p.line([plane, b.y + y, z], [plane, b.y + y + size * half, z + sign * size], g.link, b.shore, g.space)
  }
  for (let i = 0; i < g.bars; i++) {
    const length = b.w - b.dab * i
    p.box([plane + b.side, bottom + b.dab * (i + 1), 0], [b.side, b.dab, length], i % both.length ? b.shore : b.band)
    p.box([plane + b.dab, bottom + b.dab * (i + 1), -b.w * g.sign], [b.side, b.side, g.trim * (1 + half * Math.sin(i))], g.orange)
  }
}

export function mountainCamp(kit: Kit): Move {
  const { ink, group, m, root } = kit
  floor(kit)
  frame(ink)
  painting(ink)
  blankets(ink)
  comforts(ink)
  const [x, y, z] = g.candle
  ink.line([x, y, z], [x, c.eaves, z], g.link, g.black)
  ink.line([x, c.eaves, z], [c.right, c.eaves, z], g.lace, g.black)
  for (const sign of both) {
    ink.line([x, y + sign * g.trim, z], [x, y + sign * g.beam, z], g.cap, g.black)
    ink.line([x + sign * g.cap, y - g.trim, z], [x + sign * g.cap, y + g.trim, z], g.link, g.frame)
  }
  const lamp = group()
  lamp.pad(g.candle, g.globe, g.flame)
  lamp.build('Amber glass', false, true)
  const light = new PointLight('First light', new Vector3(walks.camp.x + x, c.level + y, walks.camp.z + z), m.scene)
  light.diffuse = Color3.FromHexString(g.glow)
  light.range = g.distance
  // Bound the light to the shelter batch, including the ledger by the door.
  light.includedOnlyMeshes = [ink.build('Two blankets facing east')]
  root.onDisposeObservable.addOnce(() => light.dispose())
  return ({ time, hour }) => {
    light.intensity = g.power * nightLighting(hour) * (1 + g.flicker * Math.sin(time * g.rate))
  }
}
