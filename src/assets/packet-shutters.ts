import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { fullTurnRadians as circle } from '../math/angles'
import { waitingRoom as t } from './geometry/packet-office'

const half = 0.5
const across = [-1, 1]
const edge = t.site.d * half
const height = t.lintel - t.sill
const centre = (t.lintel + t.sill) * half
const s = t.shutter

export function lifeBelt(m: MeshFactory, root: TransformNode) {
  const b = t.belt
  const z = edge + b.section * half
  const step = circle / b.sides
  const span = (b.radius + b.section * half) * step
  for (let i = 0; i < b.sides; i++) {
    const tone = i % b.gap < b.part ? b.cream : b.red
    const theta = (i - half) * step
    const x = b.x + Math.cos(theta) * b.radius
    const y = b.y + Math.sin(theta) * b.radius
    m.cylinder(x, y, z, b.section, b.section, span, b.facets, tone, root).rotation.z = theta
  }
  for (const sign of across) {
    const x = b.x + sign * b.radius
    m.box(x, b.y, z, b.rope, b.section, b.section / half, t.tar, root)
  }
}

export function ledge(m: MeshFactory, root: TransformNode) {
  const l = t.shelf
  const span = t.hole + t.jamb / half
  for (const sign of across) {
    const x = t.opening + sign * (t.hole + t.jamb) * half
    m.box(x, centre, edge, t.jamb, height, t.edge, t.cream, root)
    m.box(x, t.sill - (t.reveal + t.jamb) * half, edge + l.return, l.post, t.reveal * Math.SQRT2, l.post, t.frame, root).rotation.x = Math.PI * half * half
  }
  m.box(t.opening, t.sill, edge, span, t.jamb, l.depth, l.wood, root)
  m.box(t.opening, t.sill, edge + l.depth * half, span, l.edge, l.edge, l.face, root)
  m.box(t.opening, t.lintel, edge, span, t.jamb, t.edge, t.cream, root)
}

export function closed(m: MeshFactory, root: TransformNode) {
  const width = t.hole / s.rows
  for (let i = 0; i < s.rows; i++) {
    const x = t.opening + (i + half) * width - t.hole * half
    m.box(x, centre, edge - s.board, width - s.join, height, s.board, s.tone[i % s.tone.length], root)
  }
  m.box(t.opening, centre, edge - s.board - s.join, t.hole, height, s.board, t.tar, root)
  for (const sign of across) {
    const y = centre + sign * height * s.tilt
    m.box(t.opening, y, edge - (s.board - s.hinge) * half, t.hole, s.board, s.hinge, t.tar, root)
    for (const side of across) {
      const x = t.opening + side * s.span
      m.cylinder(x, y, edge + s.hinge * half, s.nails, s.nails, s.nails, t.belt.sides, t.brass, root).rotation.x = half * Math.PI
    }
  }
}

export function stormBrace(m: MeshFactory, root: TransformNode) {
  const size = (t.hole + t.jamb / half) / Math.cos(s.tilt)
  for (const sign of across) {
    const z = edge + t.edge * half + (sign * half + 1) * s.hinge
    m.box(t.opening, centre, z, size, s.width, s.hinge, sign > 0 ? t.faded : t.shelf.face, root).rotation.z = sign * s.tilt
    for (const side of across) {
      const x = t.opening + side * (size * half - t.jamb * half) * Math.cos(s.tilt)
      const y = centre + sign * side * (size * half - t.jamb * half) * Math.sin(s.tilt)
      m.cylinder(x, y, z + s.hinge * half, s.nails, s.nails, s.nails, t.belt.sides, t.tar, root).rotation.x = half * Math.PI
    }
  }
}
