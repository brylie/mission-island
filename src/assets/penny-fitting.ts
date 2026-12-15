import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { fittings as a } from './geometry/penny-fitting'
import { printShop as f } from './geometry/penny-post'

const sides = [-1, 1]
const half = 0.5

// Give each side separate vertices. Opposing normals at the same vertex
// would average to zero at the centre of a little sail.
export function twoSided(m: MeshFactory, node: TransformNode, name: string, tri: readonly number[], colour: string) {
  m.surface(name, [...tri, ...tri], [...a.fabric], colour, node)
}

export function fittings(m: MeshFactory, root: TransformNode) {
  const wood = m.paintSurface('wood', a.old)
  for (const sign of sides) {
    for (let i = 1; i < f.hull.length; i++) {
      const [x0, y0, , b0] = f.hull[i - 1]
      const [x1, y1, , b1] = f.hull[i]
      const dx = x1 - x0, dy = y1 - y0, dz = (b1 - b0) * sign
      const x = (x1 + x0) * half, y = (y1 + y0) * half
      const width = Math.hypot(dx, dy, dz) + a.overlap
      const z = (b0 + b1) * half
      const rail = m.box(x, y + a.lip, z * sign, width, a.lapWidth, a.lapWidth, wood, root)
      rail.rotation.y = -Math.atan2(dz, dx)
      rail.rotation.z = Math.atan2(dy, Math.hypot(dx, dz))
      const paint = m.box(x, y - a.taper, (z - a.tuck) * sign, width, a.ribbon, a.lapWidth, f.paint, root)
      paint.rotation.copyFrom(rail.rotation)
    }
    const star = m.box(a.chipX, a.chipY, a.chipZ * sign, ...a.diamond, f.bright, root)
    star.rotation.set(0, -a.skew * sign, a.roll)
    for (const [x, y, z] of a.nicks) m.box(x, y, z * sign, ...a.nick, a.chip, root)
  }
  m.cylinder(f.stem, a.stemCapY, 0, f.nose, f.nose, f.nose, f.sides, f.bright, root)
  m.sphere(f.stem, a.ringY, 0, ...a.ring, a.dark, root)
  m.box(f.mastX, a.mastY, 0, ...a.bung, a.dark, root)
  for (const y of a.turns) m.cylinder(f.mastX, y, 0, ...a.thread, f.sides, f.cord, root)
}

export function packet(m: MeshFactory, root: TransformNode) {
  m.box(f.packetX, a.paperY, 0, ...a.packet, f.sail, root)
  for (const sign of sides) m.box(f.packetX + sign * a.cornerX, a.flapY, -a.cornerZ, ...a.flap, a.fold, root).rotation.y = sign * a.flapAngle
  m.box(f.packetX, a.flapY, 0, ...a.binding, f.cord, root)
  m.box(f.packetX, a.flapY, 0, ...a.twine, f.cord, root)
  m.cylinder(f.packetX, a.stampY, 0, ...a.seal, f.sides, f.rust, root)
  m.sphere(f.packetX, a.twineY, 0, ...a.knot, a.old, root)
}

export function joiners(m: MeshFactory, root: TransformNode, east: boolean) {
  const b = a.bench
  for (const sign of sides) {
    m.box(0, b.skirtY, sign * b.skirtZ, ...b.skirt, f.varnish, root)
    for (const end of sides) m.box(b.x * sign, b.y, end * b.z, ...b.join, f.plank, root).rotation.z = b.angle * sign
    m.sphere(sign * b.x, b.pegY, b.pegZ, ...b.peg, f.iron, root)
  }
  m.box(0, b.shelfY, 0, ...b.shelf, f.plank, root)
  m.cylinder(b.bucketX, b.bucketY, 0, ...b.bucket, f.sides, f.cord, root)
  m.cylinder(b.bucketX, b.level, 0, ...b.paint, f.sides, f.lap, root)
  if (east) {
    m.cylinder(b.threadX, b.threadY, 0, ...b.thread, f.sides, f.rust, root)
    for (const y of b.spindle) m.cylinder(b.threadX, y, 0, ...b.spool, f.sides, f.varnish, root)
  }
  else {
    m.box(b.planeX, b.planeY, b.planeZ, ...b.plane, f.iron, root)
    m.sphere(b.planeX, b.gripY, b.planeZ, ...b.grip, f.varnish, root)
  }
}
