import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { coachwork, rolls, type Station } from './geometry/coachwork'
import { truckBed, truckTailLip, flatbedDeck } from './geometry/flatbed'
import { fleetPaint } from './vehicle-kit'

const sides = [-1, 1]
const half = 0.5
const halfTurn = Math.PI
const right = rolls.edge
const after = right.slice(1).reverse()
const outline = [
  ...right,
  ...after.slice(1).map(([x, y]) => [-x, y]),
  ...right.slice(0, -1).map(([x, y]) => [-x, -y]),
  ...after.map(([x, y]) => [x, -y]),
]
const stride = outline.length

function roll(m: MeshFactory, root: TransformNode, name: string, stations: readonly Station[], finish: string, offset = 0) {
  const pos: number[] = [], uv: number[] = [], faces: number[] = []
  for (const [i, [z, w, low, high]] of stations.entries()) {
    for (const [j, [u, v]] of outline.entries()) {
      pos.push(offset + u * w, low + (v + 1) * (high - low) * half, z)
      uv.push(j / stride, z)
      if (!i) continue
      const a = i * stride + j
      const b = i * stride + (j + 1) % stride
      faces.push(a - stride, a, b, a - stride, b, b - stride)
    }
  }
  const last = (stations.length - 1) * stride
  for (let j = 1; j < stride - 1; j++) faces.push(0, j, j + 1, last, last + j + 1, last + j)
  const part = m.surface(name, pos, faces, finish, root, uv)
  m.shadows.addShadowCaster(part, false)
}

export function skin(m: MeshFactory, root: TransformNode, kind: keyof typeof coachwork, finish: string) {
  const { hood, roof, bumper, inset } = coachwork[kind]
  roll(m, root, 'Rolled bonnet', hood, finish)
  roll(m, root, 'Crowned cap', roof, fleetPaint.roofCream)
  roll(m, root, 'Returned bumper', bumper, fleetPaint.bumper)
  const { z, width, height, y } = inset
  const g = rolls.guard, w = width * half, tall = height * half
  for (const side of sides) {
    const x = inset.x * side
    roll(m, root, 'Bead around lamp', [
      [z - g.depth, w, y - tall, y + tall],
      [z + g.edge, w, y - tall, y + tall],
      [z + g.bezel, w * g.lip, y - tall * g.lip, y + tall * g.lip],
    ], fleetPaint.brightTrim, x)
    roll(m, root, 'Lamp socket', [
      [z + g.inner, w * g.lip, y - tall * g.width, y + tall * g.width],
      [z + g.bezel + g.edge, w * g.width, y - tall * g.width, y + tall * g.width],
    ], fleetPaint.frame, x)
  }
}

// The depot's sunrise, repainted across the replacement tailgate board.
export function sunrise(m: MeshFactory, root: TransformNode) {
  const c = rolls.crest
  const y = truckBed.top - flatbedDeck.renderInset + truckTailLip.height * half
  const z = truckTailLip.z - (truckTailLip.thickness + c.thickness) * half
  m.box(0, y, z, c.depth, c.block, c.thickness, c.paint, root)
  const face = z - c.thickness
  const light = fleetPaint.roofCream
  const radius = c.r / half
  m.cylinder(0, y, face, radius, radius, c.thickness, c.sides, light, root).rotation.x = halfTurn * half
  m.box(0, y - c.lip, face - c.thickness, c.rail, c.bead, c.thickness, c.paint, root)
  for (const sign of sides) {
    m.box(sign * c.block, y, face, c.taper, c.bead, c.thickness, light, root)
    m.box(sign * c.arc, y - c.lip, face, c.r, c.bead, c.thickness, light, root)
    m.box(sign * c.arc, y + c.lip, face, c.dash, c.bead, c.thickness, light, root).rotation.z = sign * c.block
  }
}
