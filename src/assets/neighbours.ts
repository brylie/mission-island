import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { createCrew } from './crew'
import { headSection } from './crew-scalp'
import { garment, sweptDetail, type SweepPoint } from './crew-shapes'
import { assembly } from './garden-room'
import { crewFace } from './geometry/crew-face'
import { neighbour as n, portraits } from './geometry/neighbours'

const sides = [-1, 1]
const front = crewFace.features.normal
const diameter = 2
const raised = 0.0007
type Rig = ReturnType<typeof createCrew>

function mirrored(points: readonly SweepPoint[], side: number): SweepPoint[] {
  return points.map(([x, y, z, w, h]) => [x * side, y, z, w, h])
}

function spectacles(m: MeshFactory, root: TransformNode) {
  const b = n.wire
  sweptDetail(m, root, 'Bridge', b.gold, b.bridge, front)
  for (const sign of sides) {
    const rim: SweepPoint[] = []
    for (let i = 0; i <= b.sides; i++) {
      const t = i * Math.PI * diameter / b.sides
      const x = Math.cos(t) * b.radius
      rim.push([sign * (b.x + x), b.y + b.rise * Math.sin(t), b.z - x * b.curve, b.rim, b.rim])
    }
    sweptDetail(m, root, 'Tortoiseshell', b.cocoa, rim, front)
    sweptDetail(m, root, 'Temple', b.cocoa, mirrored(b.temple, sign), front)
  }
}

function freckles(m: MeshFactory, root: TransformNode) {
  const { softness } = crewFace.skull
  const { dots, depth, shade, sides } = n.freckle
  for (const [x, y, size] of dots) {
    const row = headSection(y)
    const z = row.center + row.depth * (1 - Math.abs(x / row.width) ** (diameter / softness)) ** (softness / diameter)
    const dot = m.sphere(x, y, z + raised, size, size, depth, shade, root, false, sides)
    dot.rotation.y = Math.asin(x / row.width)
  }
}

function portrait(m: MeshFactory, root: TransformNode, id: string) {
  if (id === 'tove') spectacles(m, root)
  if (id === 'mara' || id === 'kit') freckles(m, root)
  if (id === 'kit') {
    const p = n.pencil
    m.cylinder(...p.shaft, p.lacquer, root).rotation.x = p.tilt
    m.cylinder(...p.tip, p.wood, root).rotation.x = p.tilt
  }
  for (const sign of sides) {
    if (id === 'bram') sweptDetail(m, root, 'Salt and pepper', n.whiskers.ash, mirrored(n.whiskers.profile, sign), front)
    if (id === 'nell' || id === 'ines' || id === 'wren') {
      const p = n.stud
      m.sphere(sign * p.x, p.y, p.z, p.size, p.size, p.size, id === 'wren' ? p.glaze : p.bead, root, false, p.sides)
    }
  }
}

function apron(m: MeshFactory, root: TransformNode) {
  const a = n.apron
  garment(m, root, 'Canvas apron', a.canvas, a.cloth)
  for (const sign of sides) sweptDetail(m, root, 'Apron tie', a.canvas, mirrored(a.strap, sign), front)
  garment(m, root, 'Deep pocket', a.piping, a.pocket)
}

function scarf(m: MeshFactory, root: TransformNode, color: string) {
  const s = n.scarf
  garment(m, root, 'Neckerchief', color, s.edge)
  for (const piece of [s.knot, s.end, s.short]) sweptDetail(m, root, 'Tied ends', color, piece, front)
}

// Applied once after dressing. The shared player outfit catalogue and
// personal dyes remain untouched. Attachments move with their wearers.
export function personalise(m: MeshFactory, rig: Rig, id: string) {
  const fit = portraits[id]
  if (!fit) return
  const head = rig.head.pivot
  rig.root.scaling.set(fit.build, fit.height, fit.build)
  head.scaling.x *= fit.cheek
  head.scaling.y *= fit.chin
  rig.beat.seed = fit.habit
  rig.beat.lids = fit.lids
  rig.beat.brow = fit.brow
  const details = assembly(m, id, (root) => portrait(m, root, id))
  details.parent = head
  for (const part of details.getChildMeshes()) part.receiveShadows = false
  if (id === 'kit') {
    const hand = rig.hands[1]
    sweptDetail(m, hand, 'Blue ink', n.stain.ink, n.stain.finger, front)
    m.sphere(...n.stain.spot, n.stain.ink, hand, false)
  }
  const { straw, indigo, oilskin } = n.scarf
  if (id === 'ines') assembly(m, 'Market apron', (root) => apron(m, root)).parent = rig.body
  if (id === 'mara' || id === 'wren' || id === 'nell') {
    const color = id === 'mara' ? oilskin : id === 'wren' ? indigo : straw
    assembly(m, 'Folded scarf', (root) => scarf(m, root, color)).parent = rig.body
  }
}
