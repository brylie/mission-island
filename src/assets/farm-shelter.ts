import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { penStep, pens, type Pen } from '../farmstead'
import type { MeshFactory } from '../island-meshes'
import { quarterTurnRadians } from '../math/angles'
import type { Snapshot } from '../protocol'
import { seededRandom } from '../seeded-random'
import { groundHeight } from '../terrain'
import type { WildlifeFrame } from '../wildlife'
import { farmyard } from '../worlds/starter/layout/sites'
import { farmBoard } from './farm'
import { fieldAnimals } from './farm-stock'
import { pastureFence } from './stock-field'
import { eggNest, painted } from './farm-produce'
import { dairy } from './geometry/farm-shelter'
import type { MountLamp } from './street-lamp'

const { colours: c, pen: p } = dairy
const sides = [-1, 1]
const half = 0.5
const coarse = 3

function roof({ box }: MeshFactory, root: TransformNode) {
  const r = dairy.roof
  for (const sign of sides) {
    const slope = -sign * r.angle
    const centre = sign * r.centre
    box(centre, r.y, 0, r.width, r.thickness, r.length, c.roof, root).rotation.z = slope
    box(sign * r.verge, r.beamY, 0, ...r.eave, c.light, root)
    for (let i = 0; i < r.ribs; i++) {
      box(centre, r.y + r.raised, (i - (r.ribs - 1) * half) * r.seamGap, ...r.line, c.seam, root).rotation.z = slope
    }
    for (const end of sides) {
      box(centre, r.y, end * r.ends, ...r.fascia, c.light, root).rotation.z = slope
      box(sign * r.fork, r.rise, end * r.inset, ...r.brace, c.rail, root).rotation.z = sign * r.pitch
    }
    box(0, r.y, sign * r.inset, ...r.apex, c.frame, root)
    box(0, r.fold, sign * r.inset, ...r.sill, c.frame, root)
  }
  box(0, r.ridgeY, 0, ...r.ridge, c.iron, root)
}

function beams({ box }: MeshFactory, root: TransformNode) {
  const b = dairy.frame
  box(b.plankX, b.plankY, 0, ...b.panel, c.wall, root)
  for (let i = 0; i < b.slats; i++) {
    box(b.plankX, b.plankY, (i - (b.slats - 1) * half) * b.gap, ...b.board, c.plank, root)
  }
  for (const side of sides) {
    box(side * b.side, b.eaveY, 0, ...b.tie, c.frame, root)
    for (const z of b.uprights) {
      const x = side * b.side
      box(x, b.beam[1] * half, z, ...b.beam, c.cut, root)
      box(x, b.footY, z, ...b.plinth, c.dark, root)
      box(x, b.collarY, z, ...b.collar, c.iron, root)
      for (const sign of sides) {
        const offset = z + sign * b.strutZ
        if (Math.abs(offset) < dairy.roof.ends - b.strutZ) box(x, b.strutY, offset, ...b.strut, c.rail, root).rotation.x = sign * b.angle
      }
    }
  }
  for (const [i, z] of b.uprights.entries()) {
    if (i && i < b.uprights.length - 1) {
      for (const y of b.railY) box(0, y, z, ...b.lower, c.rail, root)
      continue
    }
    const edge = z + Math.sign(z) * b.offset
    box(0, b.panelY, z, ...b.end, c.plank, root)
    for (const y of b.stripeY) box(0, y, edge, ...b.stripe, c.light, root)
    for (const sign of sides) box(0, b.panelY, edge, ...b.endBrace, c.light, root).rotation.z = sign * b.diagonal
  }
}

function nest({ box, sphere, cylinder }: MeshFactory, root: TransformNode) {
  const n = p.nesting
  box(n.x, n.y, n.z, ...n.floor, c.rail, root)
  box(n.x - n.depth, n.sideY, n.z, ...n.back, c.dark, root)
  for (const side of sides) {
    box(n.x, n.sideY, n.z + side * n.offset, ...n.wall, c.plank, root)
    for (const end of sides) box(n.x + side * n.legs, n.footY, n.z + end * n.legs, ...n.post, c.frame, root)
  }
  box(n.x, n.roofY, n.z, ...n.roof, c.roof, root).rotation.z = n.slope
  sphere(n.x, n.strawY, n.z, ...n.bedding, c.straw, root)
  cylinder(p.rackX, n.panY, p.rackZ, ...n.pan, c.iron, root)
}

function stall(m: MeshFactory, node: TransformNode, hens: boolean) {
  const { box } = m
  const scatter = seededRandom(p.seed)
  for (let i = 0; i < p.litter; i++) {
    const tuft = box((scatter() - half) * p.litterW, p.top, (scatter() - half) * p.litterD, ...p.stick, scatter() < half ? c.shade : c.straw, node)
    tuft.rotation.y = Math.PI * scatter()
  }
  box(0, p.floor, 0, ...p.mat, c.bedding, node)
  for (const y of hens ? p.smallY : p.railY) box(p.railX, y, 0, ...p.rail, c.cut, node)
  for (const edge of sides) {
    box(p.railX, p.gateY, edge * p.gateZ, ...p.gate, c.rail, node)
    box(p.railX, p.capY, edge * p.gateZ, ...p.cap, c.light, node)
  }
  box(p.rackX, p.waterY, p.poolZ, ...p.pool, c.sea, node)
  box(p.rackX, p.lowY, p.poolZ, ...p.low, p.shallow, node)
  box(p.rackX, p.rimY, p.poolZ, ...p.rim, c.iron, node)
  if (hens) return nest(m, node)
  box(p.rackX, p.troughY, p.rackZ, ...p.trough, c.frame, node)
  const b = p.haystack
  box(b.x, b.y, b.z, ...b.bale, c.straw, node)
  for (const side of sides) box(b.x, b.y, b.z + side * b.strap, ...b.burlap, b.hue, node)
}

function feed({ cylinder, sphere }: MeshFactory, node: TransformNode, id: typeof pens[number]['id']) {
  const { nesting, browse: b, rackX, rackZ } = p
  if (id === 'hen') {
    sphere(rackX, nesting.grainY, rackZ, ...nesting.grain, c.hay, node)
    const { scratch } = p
    const roll = seededRandom(p.seed)
    for (const [x, z] of scratch.scatter) {
      for (let i = 0; i < scratch.kernels; i++) {
        const d = i ? roll() * scratch.spread : 0
        sphere(x + d * Math.cos(i), scratch.y, z + d * Math.sin(i), ...scratch.size, i % sides.length ? c.light : c.hay, node, true, coarse)
      }
    }
    return
  }
  const browse = id === 'goat'
  for (let i = 0; i < b.stems; i++) {
    const angle = Math.sin(i) * b.angle
    const z = rackZ + b.step * (i - b.stems * half)
    const x = rackX + b.sway * Math.cos(i)
    const y = (browse ? b.centre : b.hay) + b.lift * Math.cos(i)
    const colour = i % sides.length ? c.hay : c.straw
    cylinder(x, y, z, ...b.tuft, coarse, browse ? c.leaf : colour, node).rotation.z = angle
    if (browse) sphere(x - b.reach, y + b.rise, z, ...b.leaf, i % sides.length ? c.leafTip : c.leaf, node, true, coarse).rotation.y = angle
  }
}

function pen(m: MeshFactory, root: TransformNode, index: number) {
  const { name, id } = pens[index]
  const hens = id === 'hen'
  painted(m, name + ' · Rail', (part) => stall(m, part, hens), root)
  const sign = farmBoard(m, root, name.toUpperCase(), p.label, c.dark)
  sign.position.set(...p.name)
  sign.rotation.y = -quarterTurnRadians
  const water = painted(m, 'Full trough', (part) => {
    m.box(p.rackX, p.rimY + p.glow, p.poolZ, ...p.surface, c.water, part)
    m.box(p.rackX + p.glintX, p.shineY, p.poolZ, ...p.shine, c.light, part)
  }, root)
  const straw = painted(m, 'Clean straw', (part) => {
    const roll = seededRandom(p.seed + index + 1)
    for (let i = 0; i < p.litter; i++) {
      const stick = m.box((roll() - half) * p.litterW, p.top, (roll() - half) * p.litterD, ...p.stick, roll() < half ? c.straw : c.hay, part)
      stick.rotation.y = roll() * Math.PI
    }
  }, root)
  const fodder = painted(m, pens[index].feed, (part) => feed(m, part, id), root)
  const eggs = hens ? painted(m, 'Eggs to gather', (part) => eggNest(m, part, 0, 0, 0), root) : undefined
  eggs?.scaling.setAll(p.nesting.scale)
  eggs?.position.set(p.nesting.x + p.nesting.out, p.nesting.eggs, p.nesting.z)
  return (step: ReturnType<typeof penStep>, watered: boolean) => {
    water.setEnabled(watered || step === 'rest')
    straw.setEnabled(step !== 'prepare')
    fodder.setEnabled(step !== 'prepare' && step !== 'feed' && step !== 'rest')
    eggs?.setEnabled(step === 'collect')
  }
}

function createPen(m: MeshFactory, root: TransformNode, index: number) {
  const stall = new TransformNode(pens[index].name + ' · Bay', m.scene)
  stall.parent = root
  stall.position.z = farmyard.pens[0].z - farmyard.pens[index].z
  const show = pen(m, stall, index)
  let prior = ''
  return (state?: Snapshot) => {
    const data: Pen = state?.farmstead.herd[index] ?? { step: 'prepare', watered: false }
    const step = penStep(data, state?.islandTime ?? 0)
    const key = step + String(data.watered)
    if (key !== prior) show(step, data.watered)
    prior = key
  }
}

export function farmShelter(m: MeshFactory, shade: ShaderMaterial, mount: MountLamp) {
  const at = farmyard.pens[0]
  const root = new TransformNode('Island Farm · Livestock', m.scene)
  const barn = painted(m, 'Island Farm · Open dairy', (node) => {
    roof(m, node)
    beams(m, node)
  }, root)
  barn.position.set(at.x, groundHeight(at), at.z)
  barn.rotation.y = Math.PI
  mount(root, { x: at.x - dairy.roof.centre, y: barn.position.y, z: at.z }, { pendantTop: dairy.roof.y })
  const { apron } = dairy
  m.box(apron.x, apron.y, 0, ...apron.size, m.paintSurface('sand', apron.hue), barn, false).receiveShadows = true
  const stalls = pens.map((_, i) => createPen(m, barn, i))
  pastureFence(m, root, shade)
  const move = fieldAnimals(m, shade, root)
  return { root, update(frame: WildlifeFrame, state?: Snapshot) {
    for (const update of stalls) update(state)
    move(frame, state)
  } }
}
