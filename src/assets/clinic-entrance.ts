import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { quarterTurnRadians } from '../math/angles'
import { civic as c } from './geometry/civic'
import { sweptDetail, type SweepPoint } from './crew-shapes'

const half = 0.5
const across = [-1, 1]
const { entrance: door, badge, sea, brass, seal } = c.clinic

// Two earpieces, a short loop, a listening end and a heart. Each stroke
// follows the face of the enamel sign in its own local frame.
export function clinicBadge(m: MeshFactory, root: TransformNode, x: number, y: number, z: number, scale: number) {
  function disk(size: number, depth: number, dye: string) {
    m.cylinder(x, y, z - scale * depth, scale * size, scale * size, scale * seal.depth, seal.sides, dye, root).rotation.x = quarterTurnRadians
  }
  disk(seal.rim, seal.face, brass)
  disk(seal.close, seal.depth, c.ivory)
  const face = z - scale * (seal.depth + seal.face)
  const wire = badge.stroke * scale
  for (const line of [badge.hose, badge.stem]) {
    const path = line.map(([u, v]): SweepPoint => [x + u * scale, y + v * scale, face, wire, wire])
    sweptDetail(m, root, 'Listening tube', sea, path, [0, 0, -1], badge.sides)
  }
  for (const [u, v, diameter] of badge.ends) {
    const d = diameter * scale
    m.sphere(x + u * scale, y + v * scale, face, d, d, wire + wire, sea, root)
  }
  for (const side of across) {
    const lobe = m.sphere(x + side * badge.offset * scale, y + badge.rise * scale, face, scale * badge.w, scale * badge.h, wire + wire, badge.lacquer, root)
    lobe.rotation.z = -side * badge.turn
  }
}

// The door sits between the two side casements. The sloping granite apron
// ends at the edge of the worn path. Its top follows clinicRamp exactly.
export function clinicEntrance(m: MeshFactory, root: TransformNode) {
  const d = door
  const top = d.top + d.height
  const y = d.top + d.height * half
  const w = d.width * half
  const pitch = Math.atan2(d.top - d.foot, d.run)
  const rise = (d.top + d.foot) * half
  const depth = Math.hypot(d.run, d.top - d.foot)
  const sill = m.box(0, rise - d.bed * half * Math.cos(pitch), d.bed * half * Math.sin(pitch) - d.run * half, d.path, d.bed, depth, m.paintSurface('stone', d.granite), root)
  sill.rotation.x = -pitch
  m.box(0, y, -d.leaf * half, d.width, d.height, d.leaf, sea, root)
  for (const side of across) {
    const x = side * w
    m.box(x, y, -d.stile * half, d.stile, d.height, d.stile, c.ivory, root)
    m.box(x, d.top + d.shoe * half, -d.stile * half, d.stile + d.lip, d.shoe, d.stile + d.lip, c.ink, root)
    m.box(side * w, top + d.trim - d.brace, -d.brace, d.trim, d.arm, d.trim, sea, root).rotation.x = -quarterTurnRadians * half
  }
  m.box(0, top, -d.stile * half, d.width + d.stile, d.stile, d.stile, c.ivory, root)
  const z = -d.leaf
  m.box(0, d.glass, z, d.pane, d.pane, d.lip, c.ivory, root)
  clinicBadge(m, root, 0, d.glass, z - d.lip, d.scale)
  m.box(0, d.top + d.plate, z, d.width - d.stile, d.plate, d.lip, brass, root)
  m.box(-d.handle, d.latch, z - d.grip, d.bar, d.span, d.bar, brass, root)
  for (const side of across) m.box(-d.handle, d.latch + side * (d.span - d.bar) * half, z - d.grip * half, d.bar, d.bar, d.grip, brass, root)
  const cap = top + d.crown
  m.box(0, cap, -d.cover * half, d.path, d.stile, d.cover, c.ink, root).rotation.x = -d.angle
  m.box(0, cap - d.cover * half * Math.sin(d.angle), -d.cover, d.path, d.trim, d.trim, c.ochre, root)
}
