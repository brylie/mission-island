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
  // Both jambs fill the recess. Plaster sharing even half a jamb face
  // draws flickering triangles when looking in along the shelf.
  const outside = opening.width + opening.jamb + opening.jamb
  const side = (w - outside) * half
  for (const sign of [-1, 1]) {
    block((w - side) * half * sign, h * half, -front, side, h, -front - front, material)
    block((opening.width + opening.jamb) * half * sign, opening.height * half, opening.depth * half, opening.jamb, opening.height, opening.depth, wood)
  }
  const cap = h - opening.height
  block(0, h - cap * half, -front, outside, cap, -front - front, material)
  const rear = -front - front - opening.depth
  block(0, opening.height * half, opening.depth + rear * half, outside, opening.height, rear, material)
  block(0, opening.height * half, opening.depth - opening.jamb * half, opening.width, opening.height, opening.jamb, dark)
  return block
}
