import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Material } from '@babylonjs/core/Materials/material'
import type { MeshFactory } from '../island-meshes'
import { waitingRoom as t } from './geometry/packet-office'

const half = 0.5
const across = [-1, 1]
const edge = t.site.d * half
const top = t.sill + t.jamb * half
const c = t.ticket
const depth = edge - t.shelf.depth * half

// A wooden fare press. The long red handle comes from the same workshop
// as the two on the market organ.
function farePress(m: MeshFactory, root: TransformNode) {
  const x = c.penX
  const support = top + c.press[1]
  m.box(x, top + c.press[1] * half, edge, ...c.press, c.till, root)
  const hinge = edge - c.press[2] * half + c.leverW
  for (const sign of across) m.box(x + sign * c.leverW, support + c.lever * half, hinge, c.leverW, c.lever, c.leverW, t.brass, root)
  m.box(x, support + c.lever, hinge, c.grip, c.leverW, c.leverW, t.ink, root)
  m.box(x, support + c.lever, hinge + c.stem * half, c.leverW, c.leverW, c.stem, t.ink, root)
  m.cylinder(x, support + c.lever, hinge + c.stem, c.knob, c.knob, c.grip, t.belt.sides, c.handle, root).rotation.z = Math.PI * half
  m.cylinder(x, support + c.lever * half, edge + c.note, c.leverW, c.knob, c.lever, t.belt.facets, t.brass, root)
  m.box(x, support + c.slip, edge + c.note, c.grip, c.slip, c.knob, c.ink, root)
  const tx = x - c.press[0] - c.note
  const bundles = [c.pier, c.card, c.pier]
  for (const [i, tone] of bundles.entries()) {
    const at = edge + i * c.slip
    const base = top + c.ticket[1] * i
    m.box(tx, base + c.ticket[1] * half, at, ...c.ticket, tone, root).rotation.y = c.turn * i
  }
  const py = top + c.ticket[1] * bundles.length
  m.box(tx, py + c.dividing * half, edge, c.ticket[0], c.dividing, c.ticket[2], c.card, root)
  const above = py + c.dividing
  m.cylinder(tx - c.seal, above, edge, c.stamp, c.stamp, c.dividing, t.belt.facets, c.red, root)
  m.box(tx + c.tear, above, edge, c.dividing, c.dividing, c.ticket[2], c.ink, root)
  for (const side of across) m.box(tx + c.note, above, edge + side * c.slip, c.seal, c.dividing, c.dividing, c.ink, root)
}

function timeCard(m: MeshFactory, root: TransformNode) {
  const y = c.base + c.board[1] * half
  const face = c.depth + c.board[2] * half
  m.box(c.x, y, c.depth, ...c.board, c.card, root)
  for (const side of across) m.box(c.x + side * c.penX, y, c.depth * half, c.post, c.board[1], c.depth, c.fence, root)
  m.box(c.x, y + c.top, face, ...c.title, t.hatch, root)
  for (const sign of across) {
    const x = c.x + sign * c.board[0] * half
    m.box(x, y, c.depth, c.post, c.board[1], c.post, c.wood, root)
    m.box(c.x, y + sign * c.board[1] * half, c.depth, c.board[0] + c.post, c.post, c.post, c.wood, root)
  }
  for (const [i, length] of c.run.entries()) {
    const h = y + c.centre - (i + half) * c.row
    m.box(c.x + (length - c.title[0]) * half, h, face, length, c.note, c.note, c.ink, root)
    m.box(c.x + c.penX, h, face, c.row, c.levy, c.note, c.red, root)
  }
}

function mailSlots(m: MeshFactory, root: TransformNode) {
  const b = t.mail
  const depth = b.depth * half
  const front = b.depth + b.t
  const wide = b.w / b.slots
  const low = b.y - b.h * half
  for (const side of across) {
    m.box(b.x + side * b.w * half, b.y, depth, b.t, b.h, b.depth, c.wood, root)
    m.box(b.x, b.y + side * b.h * half, depth, b.w + b.t, b.t, b.depth, c.wood, root)
  }
  m.box(b.x, b.y, depth, b.w, b.h, b.t, c.fence, root)
  m.box(b.x, low + b.level, depth, b.w, b.t, b.depth, c.wood, root)
  for (let i = 0; i < b.slots; i++) {
    const x = b.x + wide * (i + half) - b.w * half
    const start = low + b.level + b.t * half
    const height = b.h - b.level
    if (i) m.box(x - wide * half, start + height * half, depth, b.t, height, b.depth, t.shelf.face, root)
    m.box(x, low + b.level * half, b.depth, wide - b.pad, b.level - b.t, b.t, t.shelf.face, root)
    m.box(x, low + b.level * half, front, b.mark, b.t, b.t, t.brass, root)
    for (let n = 0; n <= i; n++) {
      const centre = start + (n + half) * b.pad
      m.box(x, centre, b.depth, b.paper, b.pad, b.bundle, b.colours[n + i], root).rotation.y = b.cant * (n - i)
    }
  }
}

export function windowWork(m: MeshFactory, root: TransformNode, bulb: Material) {
  const l = t.glow
  m.box(t.opening, top - c.shelf[1] * half, depth - c.shelf[2] * half, ...c.shelf, c.wood, root)
  m.box(t.opening, (top + t.lintel) * half, 0, c.shelf[0], t.lintel - top, c.post, t.frame, root)
  const lead = (t.opening + c.penX) * half
  m.cylinder(lead, l.at, l.spot, l.glass, l.glass, l.glass, t.belt.sides, bulb, root)
  const to = t.lintel + c.shelf[1]
  m.cylinder(lead, (to + l.at) * half, l.spot, c.note, c.note, to - l.at, t.belt.sides, t.ink, root)
  m.cylinder(lead, l.at + l.glass * half, l.spot, c.knob, l.cap, c.row, t.belt.sides, t.ochre, root)
  m.box(t.opening, to, l.spot * half, c.shelf[0], c.post, edge / half, c.wood, root)
  timeCard(m, root)
  mailSlots(m, root)
  farePress(m, root)
}
