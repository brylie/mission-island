import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { hanging as b } from './geometry/mill-hanging'
import { mill } from './geometry/old-mill'
import { lanternWater } from './geometry/lantern-site'

const half = 0.5
const across = [-1, 1]
const a = mill.fixtures
const { hall } = lanternWater

function bench(m: MeshFactory, root: TransformNode) {
  const p = b.pad
  const y = a.seat + a.bench[1] * half
  for (const [x, tone, yaw] of p.places) {
    // Woven cover turned down over the lip of the seat.
    const z = a.apron + yaw
    m.box(x, y + p.foam * half, z, p.w, p.foam, p.d, tone, root).rotation.y = yaw
    for (const sign of across) {
      const along = (p.w * half - p.edge) * sign
      const x0 = x + along * Math.cos(yaw), z0 = z - along * Math.sin(yaw)
      m.box(x0, y + p.foam, z0, p.stitch, p.lip, p.d, b.hem, root).rotation.y = yaw
      m.box(x0, y, a.apron, p.edge, p.foam, a.bench[2] + p.lip, b.hem, root)
      m.box(x0, y - p.web * half, a.apron - a.bench[2] * half, p.edge, p.web, p.lip, b.cord, root)
    }
  }
}

export function fittings(m: MeshFactory, root: TransformNode) {
  const t = b.trim
  const end = hall.d * half
  const face = end - mill.bay.frame * half
  const foot = a.feet - a.leg
  for (const side of across) {
    // A lower lining protects the red boards where chairs used to rub.
    const x = side * (hall.w * half - mill.bay.thickness * half)
    m.box(x, t.ledge * half, 0, t.inset, t.ledge, hall.d, mill.oak, root)
    m.box(x, t.ledge, 0, t.strip, t.inset, hall.d, mill.beams, root)
    m.box(x, t.base, 0, t.strip, t.base, hall.d, mill.beams, root)
    m.box(side * a.feet, a.rise - t.brace * half, a.z, t.apron, t.brace, a.table[2] + t.inset, mill.oak, root)
    m.box(side * foot, t.base, a.apron, a.leg + t.inset, t.inset, a.bench[2] + t.inset, mill.oak, root)
    m.box(side * a.feet, a.rise, a.z - a.table[2] * half, t.base, t.apron, t.inset, b.cord, root)
    m.cylinder(side * a.feet, a.rise, a.z - a.table[2] * half - t.inset * half, t.brass, t.brass, t.brass, b.sides, b.ink, root).rotation.x = half * Math.PI
  }
  m.box(0, t.base, a.apron, foot / half, t.inset, t.width, mill.beams, root)
  m.box(0, a.rise - a.table[1] * half, a.z - a.table[2] * half + t.depth, a.feet / half, t.base, t.depth, mill.oak, root)
  m.box(0, t.ledge * half, face, hall.w, t.ledge, t.inset, mill.oak, root)
  m.box(0, t.ledge, face, hall.w, t.inset, t.depth, mill.beams, root)
  m.box(0, t.rail, face, hall.w, t.strip, t.depth, mill.beams, root)
  bench(m, root)
}
