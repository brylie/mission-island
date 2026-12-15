import type { Material } from '@babylonjs/core/Materials/material'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'

const half = 0.5
type Opening = { width: number, height: number, depth: number, jamb: number }

// Cut into the original footprint. Local -Z always faces the street.
export function wallRecess(m: MeshFactory, root: TransformNode, material: Material, w: number, h: number, front: number, opening: Opening, wood: string, dark: string) {
  function block(x: number, y: number, z: number, width: number, height: number, depth: number, dye: string | Material) {
    return m.box(x, y, front + z, width, height, depth, dye, root)
  }
  const side = (w - opening.width - opening.jamb) * half
  for (const sign of [-1, 1]) {
    block((w - side) * half * sign, h * half, -front, side, h, -front - front, material)
    block((opening.width + opening.jamb) * half * sign, opening.height * half, opening.depth * half, opening.jamb, opening.height, opening.depth, wood)
  }
  const cap = h - opening.height
  block(0, h - cap * half, -front, opening.width + opening.jamb, cap, -front - front, material)
  const rear = -front - front - opening.depth
  block(0, opening.height * half, opening.depth + rear * half, opening.width + opening.jamb, opening.height, rear, material)
  block(0, opening.height * half, opening.depth - opening.jamb * half, opening.width, opening.height, opening.jamb, dark)
  return block
}
