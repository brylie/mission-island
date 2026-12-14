import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { fullTurnRadians as circle } from '../math/angles'
import { bellForm as f } from './geometry/bay-bells'

const pointSpacing = 2
const half = 0.5

export function insignia(m: MeshFactory, root: TransformNode, bell: number, size: number, colour: string) {
  const edges = [f.kite, f.star, f.sun][bell]
  const vertices = [0, 0, 0], faces: number[] = []
  for (let i = 0; i < edges; i++) {
    const theta = circle * i / edges
    const radius = size * half * (edges === f.star && i % pointSpacing ? f.inset : 1)
    vertices.push(Math.sin(theta) * radius, Math.cos(theta) * radius, 0)
    faces.push(0, i + 1, (i + 1) % edges + 1)
  }
  // Polygon normals point along +Z in the engine's left-handed frame.
  return m.surface('Bell enamel', vertices, faces, m.paint(colour, true), root)
}
