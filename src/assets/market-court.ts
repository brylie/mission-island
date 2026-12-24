import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { lunchSpecial, recipes, type Farmstead } from '../farmstead'
import type { MeshFactory } from '../island-meshes'
import { quarterTurnRadians } from '../math/angles'
import { groundHeight } from '../terrain'
import type { Point } from '../world'
import { marketPaving, farmyard as site } from '../worlds/starter/layout/sites'
import { patches } from './contact-shade'
import { farmBoard } from './farm'
import { displayTrays } from './farm-basket'
import { painted } from './farm-produce'
import { supplyLook } from './geometry/farm-supplies'
import { groundContact } from './geometry/contact-shade'
import { farmSizes } from './geometry/farmstead'
import { court } from './geometry/market-court'
import { longTable, marketRange } from './market-kitchen'
import type { MountLamp } from './street-lamp'

const { paint: c, tent: t } = court
const { paint: wood } = supplyLook
const half = 0.5
const sides = [-1, 1]
const folds = 4

function base(m: MeshFactory, name: string, root: TransformNode, at: Point) {
  const part = new TransformNode(name, m.scene)
  part.parent = root
  part.position.set(at.x, groundHeight(at), at.z)
  return part
}

function canopy({ box, sphere }: MeshFactory, part: TransformNode, canvas: string) {
  const middle = (t.stripes - 1) * half
  for (let i = 0; i < t.stripes; i++) {
    const x = t.spread * (i - middle)
    const dye = i % sides.length ? c.paper : canvas
    box(x, t.fabricY, 0, ...t.canopy, dye, part).rotation.x = t.angle
    box(x, t.endY, -t.ends, ...t.valance, dye, part)
    sphere(x, t.hem, -t.ends, ...t.scallop, dye, part, true, t.segments)
  }
  box(0, t.highY, t.ends, ...t.ridge, wood.wood, part)
  box(0, t.lipY, -t.ends, ...t.eave, wood.wood, part)
  for (const sign of sides) {
    for (const z of [t.front, t.rear]) {
      box(sign * t.poles, t.height, z, ...t.pole, wood.cedar, part)
      box(sign * t.poles, t.foot, z, ...t.shoe, wood.wood, part)
      for (const y of t.band) box(sign * t.poles, y, z, ...t.ring, c.brass, part)
      box(sign * t.corner, t.braceY, z, ...t.brace, wood.rail, part).rotation.z = sign * t.slope
    }
  }
}

function counter({ box }: MeshFactory, root: TransformNode, hue: string) {
  box(0, t.y, 0, ...t.counter, wood.lip, root)
  box(0, t.faceY, 0, ...t.frame, wood.base, root)
  for (let i = 0; i < t.planks; i++) {
    const x = (i - (t.planks - 1) * half) * t.step
    box(x, t.faceY, t.edge, ...t.slat, i % sides.length ? wood.cedar : wood.rail, root)
  }
  for (const y of t.heights) box(0, y, t.near, ...t.panel, wood.base, root)
  box(0, t.midpoint, t.fabric, ...t.runner, hue, root)
  for (const sign of sides) box(sign * t.border, t.midpoint, t.thread, ...t.stripe, c.paper, root)
}

function display({ box, cylinder, sphere }: MeshFactory, part: TransformNode) {
  const f = court.planter
  const s = t.scale
  box(0, t.rearY, t.back, ...t.stand, wood.rail, part)
  cylinder(f.x, f.y, f.z, ...f.pot, c.rust, part)
  for (const angle of f.angles) {
    const x = f.x + f.reach * Math.sin(angle)
    const y = angle ? f.tipY : f.top
    box(f.x + f.main * Math.sin(angle), f.tall, f.z, ...f.stem, c.moss, part).rotation.z = -angle * half
    sphere(x, y, f.z, ...f.petals, c.egg, part, true, t.segments).rotation.z = angle
    sphere(x, y, f.faceZ, ...f.hearts, wood.base, part, true, t.segments)
    sphere(x, f.leafY, f.z, ...f.leaf, c.moss, part, true, t.segments).rotation.set(angle, angle, f.tilt)
  }
  box(s.x, s.baseY, s.z, ...s.base, c.sky, part)
  cylinder(s.x, s.centre, s.z, ...s.dial, c.bowl, part).rotation.x = quarterTurnRadians
  cylinder(s.x, s.centre, s.dialZ, ...s.face, c.paper, part).rotation.x = quarterTurnRadians
  box(s.needleX, s.y, s.needleZ, ...s.hand, c.coral, part).rotation.z = s.tilt
  cylinder(s.x, s.trayY, s.z, ...s.tray, c.brass, part)
}

function booth(m: MeshFactory, root: TransformNode, food: boolean) {
  const title = food ? 'FARMERS MARKET' : 'MARKET KITCHEN'
  const stand = base(m, title, root, food ? site.stall : site.kitchen)
  const hue = food ? c.green : c.coral
  painted(m, 'Striped awning', (part) => {
    canopy(m, part, hue)
    counter(m, part, hue)
    if (food) display(m, part)
  }, stand)
  farmBoard(m, stand, title, t.title, food ? c.greenShade : c.rust).position.set(0, t.signY, t.signZ)
  return stand
}

function flags({ box, cylinder }: MeshFactory, part: TransformNode) {
  const f = court.flags
  const line = f.front - f.extension
  for (const side of sides) {
    box(side * f.posts, f.y, f.front, ...f.pole, wood.rail, part)
    box(side * f.posts, f.top, f.front - f.extension * half, ...f.arm, f.extension, wood.rail, part)
    box(side * f.posts, f.top, line, ...f.cap, c.brass, part)
  }
  const span = f.posts + f.posts
  const height = (u: number) => f.top - f.sag * Math.sin(Math.PI * u / f.pennants)
  for (let i = 0; i < f.pennants; i++) {
    const x = (i + half) * span / f.pennants - f.posts
    const y = height(i + half)
    const tilt = Math.atan2(height(i + 1) - height(i), span / f.pennants)
    box(x, y, line, ...f.thread, wood.base, part).rotation.z = tilt
    if (i + half === f.pennants * half) continue // Leave the middle of the cord for the lamp.
    const flag = cylinder(x, y - f.drop * half, line, f.width, 0, f.drop, folds, f.colours[i % f.colours.length], part)
    flag.scaling.z = f.depth
    flag.rotation.z = tilt
  }
}

function courtStone(m: MeshFactory, root: TransformNode, shade: ShaderMaterial) {
  const g = court.court
  const paving = base(m, 'Seabrook cobbles', root, marketPaving)
  m.box(0, g.y, 0, ...g.size, m.paintSurface('concrete', c.stone), paving, false).receiveShadows = true
  painted(m, 'Border stones', (part) => {
    for (const sign of sides) {
      for (let i = 0; i < g.row; i++) m.box(g.edgeX * sign, 0, g.start + i * g.step, ...g.kerb, i % sides.length ? c.ash : c.warm, part)
      for (let i = 0; i < g.count; i++) m.box(g.first + i * g.gap, 0, sign * g.edgeZ, ...g.paver, i % sides.length ? c.warm : c.ash, part)
    }
  }, paving)
  const patch = patches()
  for (const id of ['table', 'kitchen', 'stall'] as const) {
    const { x, z } = site[id]
    patch.add(x, g.y + g.size[1] * half + groundContact.lift, z, farmSizes[id].w * half, farmSizes[id].d * half, groundContact.fitting)
  }
  patch.draw(m, shade, 'Market ground contact').parent = root
}

export function marketCourt(m: MeshFactory, shade: ShaderMaterial, mount: MountLamp) {
  const root = new TransformNode('Seabrook · Lunch court', m.scene)
  courtStone(m, root, shade)
  const pennants = painted(m, 'Market bunting', (part) => flags(m, part), root)
  pennants.position.set((site.stall.x + site.kitchen.x) * half, groundHeight(site.stall), site.stall.z)
  const { x, y, z } = pennants.position
  const { front, extension, top, sag } = court.flags
  mount(root, { x, y, z: z + front - extension }, { pendantTop: top - sag })
  const finger = base(m, 'Farm lane sign', root, site.sign)
  const f = court.finger
  finger.rotation.y = f.angle
  m.box(0, f.height, 0, ...f.frame, wood.wood, finger)
  m.box(0, f.top, 0, ...f.cap, c.brass, finger)
  farmBoard(m, finger, 'MARKET LUNCH', f.size, c.rust).position.y = f.y
  const stall = booth(m, root, true)
  const trays = displayTrays(m, stall, 'market')
  const specials = new Map<string, ReturnType<typeof farmBoard>>()
  function announce(text: string) {
    if (!specials.has(text)) {
      const board = farmBoard(m, stall, text, t.menu, c.chalk)
      board.position.set(t.offset, t.menuY, t.menuZ)
      specials.set(text, board)
    }
    for (const [name, board] of specials) board.setEnabled(name === text)
  }
  const cook = marketRange(m, booth(m, root, false))
  const share = longTable(m, base(m, 'Long table', root, site.table))
  let prior: Farmstead | undefined
  return {
    root,
    update(farm: Farmstead, time: number) {
      cook(farm.meal, time)
      if (prior === farm) return
      prior = farm
      share(farm)
      trays(farm.pantry)
      const special = lunchSpecial(farm)
      announce(special === undefined ? 'Specials all shared' : recipes[special].name)
    },
  }
}
