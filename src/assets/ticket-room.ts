import type { Material } from '@babylonjs/core/Materials/material'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { createSurfaceMaterial } from '../materials'
import { waitingRoom as t } from './geometry/packet-office'

const half = 0.5
const across = [-1, 1]
const { w, d } = t.site
const x = w * half, z = d * half
const rim = x - t.edge * half
const { roof: r } = t
const centre = (r.canopy - r.overhang) * half
const depth = d + r.canopy + r.overhang
const high = (at: number) => r.base + r.fall * ((at - centre) / depth + half)

// Rip the courses at the opening. Enough room behind the ledge to see
// the stamp rack and the route sheet even when looking in from the side.
function boarding(m: MeshFactory, root: TransformNode) {
  const panel = t.siding.map((tone) => createSurfaceMaterial(m.scene, 'wood', tone, t.timber))
  const width = w / t.boards
  const side = d / t.boards
  const low = t.opening - t.hole * half, highX = t.opening + t.hole * half
  const face = z - t.edge * half
  for (let i = 0; i < t.boards; i++) {
    const left = width * i - x, right = left + width
    const dye = panel[Math.floor(i * Math.PI) % panel.length]
    const strip = (a: number, b: number, base: number, top: number, at: number) => {
      if (b <= a) return
      m.box((a + b) * half, (base + top) * half, at, b - a, top - base, t.edge, dye, root)
    }
    const skew = (i % across.length) * t.overlap
    strip(left, right, 0, high(-z), -face + skew)
    const here = face - skew
    strip(left, right, 0, t.sill, here)
    strip(left, Math.min(low, right), t.sill, t.lintel, here)
    strip(Math.max(left, highX), right, t.sill, t.lintel, here)
    strip(left, right, t.lintel, high(z), here)
    const at = (i + half) * side - z, height = high(at)
    for (const sign of across) m.box(sign * (rim - skew), height * half, at, t.edge, height, side, dye, root)
  }
  for (const sign of across) {
    const at = sign * z
    m.box(0, t.base * half, at - sign * t.shadow, w, t.base, t.beam, t.frame, root)
    for (const s of across) m.box(s * rim, high(at) * half, at - sign * t.shadow, t.beam, high(at), t.beam, t.frame, root)
    m.box(sign * rim, t.base * half, 0, t.beam, t.base, d, t.frame, root)
  }
}

function canopy(m: MeshFactory, root: TransformNode) {
  const slope = -Math.atan2(r.fall, depth)
  const span = w + r.overhang / half
  const along = Math.hypot(depth, r.fall)
  const y = high(centre) + r.edge * half
  m.box(0, y, centre, span, r.edge, along, t.zinc, root).rotation.x = slope
  for (let i = 0; i <= r.ribs; i++) {
    const x = span * (i / r.ribs - half)
    m.box(x, y + r.edge * half, centre, r.seam, r.trim, along, t.frame, root).rotation.x = slope
  }
  for (const sign of across) {
    const at = centre + sign * depth * half
    m.box(0, high(at), at, span, r.lip, r.trim, t.cream, root).rotation.x = slope
    m.box(sign * rim, high(centre) - r.lip * half, centre, t.beam, r.lip, along, t.frame, root).rotation.x = slope
    m.box(sign * (rim - t.jamb), high(z) - (r.arm + r.lip) * half, z + r.arm * half, t.jamb, Math.SQRT2 * r.arm, t.jamb, t.cream, root).rotation.x = Math.PI * half * half
    m.box(sign * (rim - t.jamb), high(centre) - r.lip * half, centre, t.jamb, r.lip, along, t.frame, root).rotation.x = slope
  }
}

function door(m: MeshFactory, root: TransformNode, glass: Material) {
  const a = t.door
  const head = a.h + a.pad
  const face = z + a.pad
  m.box(a.x, head * half, z, a.w, head, t.edge, t.hatch, root)
  m.box(a.x, a.sill, face + a.pad, a.panel, a.panel, a.pad, t.frame, root)
  const front = face + t.shadow
  m.box(a.x, a.glassY, front, a.glassW, a.glassH, a.pad, glass, root)
  const pane = t.pane
  for (let i = 0; i < pane.folds; i++) {
    const pos = a.x - a.glassW * half + (i + half) * pane.pleat
    const dye = i % across.length ? t.door.dark : pane.glint
    m.box(pos, a.glassY, front + a.pad * half, pane.pleat, a.glassH, pane.tap, dye, root)
  }
  for (const sign of across) {
    const y = a.glassY + sign * a.glassH * half
    m.box(a.x, y, front + a.pad, a.glassW + a.rail, pane.stripe, pane.depth, t.cream, root)
    m.box(a.x, a.sill + sign * a.panel * half, front, a.panel, pane.stripe, a.pad, pane.glint, root)
  }
  m.box(a.x, a.pad + pane.kick * half, front, a.panel, pane.kick, pane.tap, pane.iron, root)
  m.box(a.x - a.offset, a.latch, front, pane.lug, pane.runner, pane.tap, t.ink, root)
  for (const sign of across) {
    m.box(a.x + sign * a.w * half, head * half, face, a.rail, head, t.edge, t.cream, root)
    m.box(a.x + sign * a.glassW * half, a.glassY, front, a.rail, a.glassH, a.rail, t.ochre, root)
    m.box(a.x, a.glassY + sign * a.glassH * half, front, a.glassW + a.rail, a.rail, a.rail, t.ochre, root)
  }
  m.box(a.x, a.glassY, front + a.pad, a.glassW, a.pad, a.pad, t.cream, root)
  m.box(a.x, a.glassY, front + a.pad, a.pad, a.glassH, a.pad, t.cream, root)
  m.box(a.x, head, face, a.w + a.rail, a.rail, t.edge, t.cream, root)
  m.sphere(a.x - a.offset, a.latch, front + a.pad, t.jamb, t.jamb, t.jamb, t.gold, root)
}

export function ticketRoom(m: MeshFactory, root: TransformNode, glass: Material) {
  m.box(0, -t.footing * half, 0, w, t.footing, d, t.tar, root)
  boarding(m, root)
  canopy(m, root)
  door(m, root, glass)
}
