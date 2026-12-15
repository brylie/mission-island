import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { fold, foldArt as f } from './geometry/sky-fold'
import { westJoint as w } from './geometry/west-ledge'
import { createSurfaceMaterial } from '../materials'
import { facetBatch, type Corner } from './stone-facets'
import { seededRandom } from '../seeded-random'

const { cot: c, half } = f
const { cup, hinge, tray } = w
const { deck: d } = fold
const pair = [-1, 1]

function mug(m: MeshFactory, group: TransformNode, x: number, z: number, side: number, colour: string) {
  const { height, diameter, rim, twist } = cup
  const base = tray.slat + tray.h * half
  const y = base + height * half
  m.cylinder(x, y, z, diameter, diameter - rim, height, f.parts, colour, group)
  for (const sign of pair) m.cylinder(x, y + sign * (height - rim) * half, z, diameter + rim, diameter + rim, rim, f.parts, cup.edge, group)
  m.cylinder(x, base + height, z, diameter - rim, diameter - rim, rim, f.parts, f.peat, group)
  for (let i = 0; i <= f.parts; i++) {
    const a = i * Math.PI / f.parts
    const edge = side * (diameter * half - rim + twist * Math.sin(a))
    m.sphere(x, y + twist * Math.cos(a), z + edge, rim, f.pin, f.pin, colour, group)
  }
}

export function smallRepairs(m: MeshFactory, group: TransformNode) {
  const repair = m.paintSurface('wood', f.oak)
  const { z, width, heel, turns, knot } = hinge
  const x = fold.screen.x
  const head = f.sail.lintel
  m.box(x, head * half, z, width, head, width, repair, group)
  m.box(x + width * half, heel, z, f.rim, hinge.patch, width + knot, f.birch, group).rotation.x = -knot
  for (let i = 0; i < turns; i++) {
    const y = heel + knot * (i - turns * half)
    m.box(x + f.lip, y, z, width + f.rim + knot, knot - f.nail * half, width + f.lip, f.rope, group).rotation.x = Math.sin(i) * f.rim
  }
  m.box(tray.x, tray.slat, tray.z, tray.w, tray.h, tray.d, repair, group)
  for (const side of pair) {
    m.box(tray.x, tray.slat * half, tray.z + side * tray.z, tray.w, tray.slat, tray.h, f.peat, group)
  }
  mug(m, group, tray.x, tray.z + cup.diameter, 1, cup.white)
  mug(m, group, tray.x + cup.twist, tray.z - cup.diameter, -1, cup.red)
}

export function wornDeck(m: MeshFactory, group: TransformNode) {
  const random = seededRandom(w.stoneSeed)
  const span = (d.end - d.back) / d.plies
  const patina = ([x, , z]: Corner): Corner => {
    const dim = Math.max(w.shadow, 1 - w.shadow * Math.max(0, Math.abs(z) - fold.bed.z) - w.copper * (d.end - x))
    return [dim, dim, dim]
  }
  const bank = facetBatch(w.scar.scale, patina)
  for (let i = 0; i < d.plies; i++) {
    const x = d.back + span * i
    const end = x + span - f.pin * half
    const light = w.scar.high + w.scar.glint * random()
    const y = 0
    const tone: Corner = [light, light - random() * w.copper, light - random() * w.copper]
    bank.face([[x, y, -d.side], [end, y, -d.side], [end, y, d.side], [x, y, d.side]], tone, random() * d.side)
  }
  bank.mesh(m, 'The boards left by the crew', createSurfaceMaterial(m.scene, 'wood', f.heart, w.floor), group)
  const bottom = d.end - d.back
  m.box(d.back + bottom * half, -d.thick * half - f.pin, 0, bottom, d.thick, d.side + d.side, f.peat, group)
  for (const z of pair) {
    m.box(d.end + d.step * half, d.lower - d.top - d.thick, z * (d.side - c.frame), d.step, d.thick, c.frame, f.pine, group)
  }
}
