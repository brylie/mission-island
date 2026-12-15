import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { quarterTurnRadians } from '../math/angles'
import { carvePenny } from './penny-post'
import { printRoom as p } from './geometry/print-room'
import { gathering, greenModel, houseStock } from './geometry/green-life'
import { printShop } from './geometry/penny-post'
import { twoSided } from './penny-fitting'
import { paintedStock } from './painted-stock'

const half = 0.5
const across = [-1, 1]
const { stall: s, finishes: f } = greenModel
const top = gathering.stall.h + s.lip * half
const { board: b, rail, backing, ink, boat, line, proofs: q, handle, pennants: flags } = p

function timber(m: MeshFactory, root: TransformNode) {
  const panel = backing.w / backing.strips
  for (let i = 0; i < backing.strips; i++) {
    const x = (i + half) * panel - backing.w * half
    m.box(x, backing.y, backing.z, panel - backing.gap, backing.h, backing.d, backing.colours[i % backing.colours.length], root)
  }
  const nail = p.printed
  for (const sign of across) {
    const x = nail.x + sign * nail.hole
    m.sphere(x, nail.y + nail.spot, nail.z - nail.line, nail.tack, nail.tack, nail.tack, f.brass, root)
    m.cylinder(x, nail.y + nail.spot, nail.z, nail.line, nail.line, b.depth, b.sides, f.dark, root).rotation.x = quarterTurnRadians
  }
  m.box(0, rail.y, rail.z, rail.w, rail.height, rail.deep, f.dark, root)
  m.box(0, rail.y, rail.z - rail.deep * half, rail.w, rail.height, b.lip, f.gold, root)
  const left = b.left - b.pitch * half
  const w = b.n * b.pitch
  m.box(left + w * half, top + b.bin * half, b.z - b.depth, w, b.bin, b.lip, f.dark, root)
  for (let i = 0; i < b.n; i++) {
    const x = b.left + i * b.pitch
    const h = b.height + b.slots[i]
    m.box(x, top + h * half, b.z, b.width, h, b.depth, houseStock[i].colour, root).rotation.x = -b.level
    const mark = m.cylinder(x, top + h - b.depth, b.z - b.depth * half - b.level * h * half, b.hole, b.hole, b.lip, b.sides, f.brass, root)
    mark.rotation.x = quarterTurnRadians
  }
  // The cradle supports the middle stations of the same hull as Penny.
  const table = rail.y + rail.height * half
  const height = table + boat.foot - Math.min(...printShop.hull.map((row) => row[2])) * boat.scale
  const model = new TransformNode('Kit’s model', m.scene)
  model.parent = root
  carvePenny(m, model, 'sail')
  model.scaling.setAll(boat.scale)
  model.position.set(boat.x, height, boat.z)
  for (const x of boat.legs) m.box(boat.x + x * boat.scale, table + boat.foot * half, boat.z, boat.foot, boat.foot, boat.beam, f.cream, root)
}

function tools(m: MeshFactory, root: TransformNode) {
  m.sphere(ink.x, top, ink.z, ...ink.stain, ink.paint, root, false)
  m.cylinder(ink.x, top + ink.depth * half, ink.z, ink.width, ink.base, ink.depth, ink.sides, f.cream, root)
  m.cylinder(ink.x, top + ink.depth, ink.z, ink.width, ink.width, ink.lip, ink.sides, ink.paint, root)
  for (const a of ink.tilts) {
    const x = ink.x - Math.sin(a) * ink.neck
    const y = top + ink.depth + Math.cos(a) * ink.neck
    m.cylinder((ink.x + x) * half, (top + ink.depth + y) * half, ink.z, ink.stick, ink.stick, ink.neck + ink.lip, ink.sides, f.gold, root).rotation.z = a
    m.sphere(x, y, ink.z, ink.brush, ink.lip + ink.brush, ink.brush, ink.paint, root).rotation.z = a
  }
  const cy = top + line.height * half + line.ends
  m.cylinder(line.x, cy, line.z, line.waist, line.waist, line.height, ink.sides, line.rope, root)
  for (const side of across) m.cylinder(line.x, cy + side * (line.height + line.ends) * half, line.z, line.r, line.r, line.ends, ink.sides, f.cream, root)
  for (const [i, colour] of q.paint.entries()) {
    m.box(q.x + q.slip * Math.sin(i), top + (i + half) * q.h, q.z, q.w, q.h, q.d, colour, root).rotation.y = Math.sin(i) * q.turn
  }
  const stamp = top + q.paint.length * q.h
  m.box(q.x, stamp + q.sheet * half, q.z, handle.width, q.sheet, handle.d, ink.paint, root)
  for (const side of across) m.box(q.x + side * handle.span, stamp + q.sheet + handle.rise * half, q.z, handle.stem, handle.rise, handle.stem, f.brass, root)
  m.box(q.x, stamp + q.sheet + handle.rise, q.z, handle.width, handle.height, handle.d, f.dark, root)
}

function bunting(m: MeshFactory, root: TransformNode) {
  const span = (flags.a + flags.a) / flags.steps
  const y = (x: number) => {
    const t = x / flags.a
    return flags.y + flags.slack * (t * t - 1)
  }
  for (let i = 0; i < flags.steps; i++) {
    const u = -flags.a + i * span
    const v = u + span
    const mid = (y(u) + y(v)) * half
    const x = u + span * half
    const length = Math.hypot(span, y(v) - y(u))
    m.box(x, mid, flags.z, length, flags.line, flags.line, f.cream, root).rotation.z = Math.atan2(y(v) - y(u), span)
    if (Math.abs(x) < flags.clear || i === 0 || i === flags.steps - 1) continue
    const dz = flags.z - Math.cos(i) * flags.tuck
    twoSided(m, root, 'Offcut', [u + flags.tuck, y(u), flags.z, v - flags.tuck, y(v), flags.z, x, mid - flags.drop, dz], flags.tints[i % flags.tints.length])
  }
}

export function printRoom(m: MeshFactory, root: TransformNode) {
  timber(m, root)
  tools(m, root)
  bunting(m, root)
  paintedStock(root)
}
