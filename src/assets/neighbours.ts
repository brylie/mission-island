import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { createCrew } from './crew'
import { garment, sweptDetail, type SweepPoint } from './crew-shapes'
import { assembly } from './garden-room'
import { crewFace } from './geometry/crew-face'
import { neighbour as n, portraits } from './geometry/neighbours'

const sides = [-1, 1]
const front = crewFace.features.normal
type Rig = ReturnType<typeof createCrew>

function mirrored(points: readonly SweepPoint[], side: number): SweepPoint[] {
  return points.map(([x, y, z, w, h]) => [x * side, y, z, w, h])
}

function portrait(m: MeshFactory, root: TransformNode, id: string) {
  if (id === 'kit') {
    const p = n.pencil
    m.cylinder(...p.shaft, p.lacquer, root).rotation.x = p.tilt
    m.cylinder(...p.tip, p.wood, root).rotation.x = p.tilt
  }
  for (const sign of sides) {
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

// Stain the resting skin itself, so the ink follows every knuckle and
// wrist turn. Vertex colours multiply the resident's own skin tone.
function ink(rig: Rig) {
  const { mesh } = rig.fingers[1]
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind)!
  const colours: number[] = []
  const stride = 3, depth = 2
  for (let i = 0; i < positions.length; i += stride) {
    let stain = 0
    for (const [x, y, z, width, height, span] of n.stain.patches) {
      const distance = Math.hypot((positions[i] - x) / width, (positions[i + 1] - y) / height, (positions[i + depth] - z) / span)
      stain = Math.max(stain, 1 - distance * distance)
    }
    for (const channel of n.stain.ink) colours.push(1 + (channel - 1) * stain)
    colours.push(1)
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colours)
}

// Applied once after dressing. The shared player outfit catalogue and
// personal dyes remain untouched. Attachments move with their wearers.
export function personalise(m: MeshFactory, rig: Rig, id: string) {
  const fit = portraits[id]
  if (!fit) return
  const head = rig.head.pivot
  // Scale the whole figure evenly and put the rest of the build into the torso.
  // An uneven root would stretch every arm and leg that turns below it.
  rig.root.scaling.setAll(fit.height)
  const breadth = fit.build / fit.height
  rig.body.scaling.x *= breadth
  rig.body.scaling.z *= breadth
  rig.fitBuild()
  head.scaling.x *= fit.cheek
  head.scaling.y *= fit.chin
  rig.beat.seed = fit.habit
  rig.beat.lids = fit.lids
  rig.beat.brow = fit.brow
  const details = assembly(m, id, (root) => portrait(m, root, id))
  details.parent = head
  for (const part of details.getChildMeshes()) part.receiveShadows = false
  if (id === 'kit') ink(rig)
  const { straw, indigo, oilskin } = n.scarf
  if (id === 'ines') assembly(m, 'Market apron', (root) => apron(m, root)).parent = rig.body
  if (id === 'mara' || id === 'wren' || id === 'nell') {
    const color = id === 'mara' ? oilskin : id === 'wren' ? indigo : straw
    assembly(m, 'Folded scarf', (root) => scarf(m, root, color)).parent = rig.body
  }
  rig.fitPose()
}
