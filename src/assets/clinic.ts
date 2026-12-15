import type { Material } from '@babylonjs/core/Materials/material'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { quarterTurnRadians } from '../math/angles'
import { createIslandMaterial } from '../materials'
import { clinicBadge, clinicEntrance } from './clinic-entrance'
import { wallRecess } from './wall-recess'
import { paintedStock } from './painted-stock'
import { sweptDetail, type SweepPoint } from './crew-shapes'
import { civic as c } from './geometry/civic'

const half = 0.5
const across = [-1, 1]
const { clinic: p } = c
const { opening, apron: a, window: s, roof: r, crockery: t, seal: b, lamp } = p
type Block = ReturnType<typeof wallRecess>

function awning(m: MeshFactory, root: TransformNode, front: number) {
  // A shallow bowed awning. The front rim follows the ribs.
  const length = r.width / r.slices
  const height = (x: number) => r.y + r.rise * (1 - x * x)
  for (let i = 0; i < r.slices; i++) {
    const x = (i + half) * length - r.width * half
    const l = height(i / r.slices / half - 1), h = height((i + 1) / r.slices / half - 1)
    const pitch = Math.atan2(h - l, length)
    const span = Math.hypot(length, h - l)
    const y = (l + h) * half
    m.box(x, y, front - r.radius * half, span + r.bail, r.depth, r.radius + r.inset, p.sea, root).rotation.z = pitch
    m.box(x, y - r.depth * half, front - r.radius, span + r.bail, r.lead, r.depth, c.ivory, root).rotation.z = pitch
    if (i % r.ribInterval === 0) m.box(x - length * half, l + r.depth * half, front - r.radius * half, r.bail, r.bail, r.radius, p.brass, root)
  }
  for (const end of across) {
    const x = end * r.x
    m.box(x, r.y - r.depth, front - r.radius * half, r.strut, r.lead + r.depth, r.radius, p.sea, root)
    m.box(x, r.y - r.offset, front - r.offset, r.brace, r.length, r.strut, c.ivory, root).rotation.x = r.angle
  }
}

function cupboard(block: Block) {
  for (const y of t.ledges) {
    block(0, y - t.shelf * half, t.distance, opening.width, t.shelf, t.deep, p.sill)
    for (const [x, h, lean, dye] of t.books) {
      const px = y === t.ledges[0] ? x : -x
      block(px, y + h * half, t.distance, t.spine, h, t.deep - s.bead, dye).rotation.z = lean
      block(px - lean * t.tag, y + h * half + t.tag, t.distance - t.deep * half, t.tag, t.tag, s.bead, c.ivory).rotation.z = lean
    }
  }
}

function teaSet(m: MeshFactory, root: TransformNode, front: number, seat: number) {
  for (const [i, [x, d, sign]] of t.cups.entries()) {
    const z = front + d
    m.cylinder(x, seat + t.height * half, z, t.lip, t.base, t.height, t.sides, t.tints[i], root)
    m.cylinder(x, seat + t.height, z, t.lip + t.rim, t.lip + t.rim, t.wire, t.sides, c.ivory, root)
    m.cylinder(x, seat + t.height + t.wire * half, z, t.lip - t.rim, t.lip - t.rim, t.wire, t.sides, p.syrup, root)
    const handle = t.curve.map(([u, h]): SweepPoint => [x + sign * u, seat + h, z, t.wire, t.wire])
    sweptDetail(m, root, 'Enamel grip', c.ivory, handle, [0, 0, -1], t.segments)
  }
  const [x, d, w, h] = t.tin
  m.cylinder(x, seat + h * half, front + d, w, w, h, t.sides, c.red, root)
  m.cylinder(x, seat + h, front + d, w + t.rim, w + t.rim, t.lid, t.sides, p.brass, root)
  m.cylinder(x, seat + h * half, front + d - w * half, t.label, t.label, t.wire, t.sides, c.ivory, root).rotation.x = quarterTurnRadians
}

function counter(m: MeshFactory, root: TransformNode, front: number, block: Block) {
  const length = opening.width
  const side = length * half
  const seat = a.y + a.edge * half
  block(0, a.y * half, s.depth + a.depth * half, length, a.y, a.depth, p.sea)
  for (let i = 0; i <= a.bars; i++) block((i / a.bars - half) * (length - a.rail), a.y * half, s.depth, a.rail, a.y, a.rail, p.sky)
  block(0, a.y, a.depth * half - a.lip, a.width, a.edge, a.depth, c.ivory)
  block(0, a.y - a.edge, a.depth * half - a.lip + s.bead, length, a.edge, a.depth, p.cocoa)
  teaSet(m, root, front, seat)
  for (const end of across) {
    const x = end * side
    block(x, opening.height * half, 0, s.stile, opening.height, s.stile, p.sea)
    block(x, (s.lintel + seat) * half, -s.stile, s.bead, s.lintel - seat, s.bead, c.ivory)
    block(end * s.x, (s.lintel + seat) * half, s.pivot, s.bead, s.lintel - seat, s.bead, c.ivory)
    block(end * a.support, a.y - a.height * half, -a.rail, a.rail, a.height, a.rail, p.sea).rotation.x = -quarterTurnRadians * half
  }
  block(0, s.lintel, 0, length, s.stile, s.stile, p.sea)
}

export function clinicWall(m: MeshFactory, wall: TransformNode, plaster: Material, w: number, h: number, front: number, lightable: TransformNode) {
  const root = new TransformNode('Evening surgery', m.scene)
  root.parent = wall
  const block = wallRecess(m, root, plaster, w, h, front, opening, c.ivory, p.cocoa)
  counter(m, root, front, block)
  cupboard(block)
  const length = opening.height - lamp.y
  block(0, lamp.y + length * half, lamp.z, lamp.stem, length, lamp.stem, c.ink)
  m.cylinder(0, lamp.y, front + lamp.z, lamp.neck, lamp.width, lamp.rise, t.sides, p.sea, root)
  const shade = paintedStock(root)
  const light = createIslandMaterial(m.scene, 'Porcelain globe', lamp.linen)
  const globe = m.sphere(0, lamp.y - lamp.rise * half, front + lamp.z, lamp.ridge, lamp.ridge, lamp.ridge, light, lightable, false)
  const off = m.paint(c.ivory)
  light.emissiveColor.set(...lamp.light)
  const sign = new TransformNode('Clinic badge', m.scene)
  sign.parent = wall
  clinicBadge(m, sign, 0, b.at, front, 1)
  const gate = new TransformNode('Walk entrance', m.scene)
  gate.parent = wall
  gate.position.x = w * half
  gate.rotation.y = -quarterTurnRadians
  clinicEntrance(m, gate)
  const door = paintedStock(gate)
  const d = p.entrance
  const frost = m.paint(d.frost)
  const glass = m.box(w * half + d.leaf + d.lip, d.glass, 0, d.lip, d.pane - d.trim, d.pane - d.trim, frost, lightable, false)
  awning(m, sign, front)
  paintedStock(sign)
  function show(lit: boolean) {
    globe.material = lit ? light : off
    glass.material = lit ? light : frost
    if (lit) door.emissiveColor.set(...d.lit)
    else door.emissiveColor.setAll(0)
    const [red, green, blue] = lit ? lamp.intensity : lamp.dim
    shade.emissiveColor.set(red, green, blue)
  }
  show(false)
  return show
}
