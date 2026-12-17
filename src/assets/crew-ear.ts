import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { CrewAppearance } from '../crew-appearance'
import type { MeshFactory } from '../island-meshes'
import { closedRings } from './crew-shapes'
import { crewEar } from './geometry/crew-face'

const halfTurns = 2
const fullTurn = Math.PI * halfTurns

// Carve the bowl into the outward-facing quadrant. Leave a roll around its
// edge and a full lobe below, with the inner half still rooted in the skull.
export function createCrewEar(meshes: MeshFactory, head: TransformNode, side: number, color: string) {
  const { center, shapes, sides, hollow, helix } = crewEar
  const positions: number[] = [], colors: number[] = []
  for (const [y, x, z, width, depth] of crewEar.contour) {
    for (let i = 0; i < sides; i++) {
      const angle = side * i * fullTurn / sides
      const u = Math.atan2(Math.sin(angle - hollow.angle), Math.cos(angle - hollow.angle)) / hollow.spread
      const v = (y - hollow.y) / hollow.height
      const bowl = Math.exp(-u * u - v * v)
      const rim = (Math.hypot(u, v) - helix.radius) / helix.width
      const inset = bowl * hollow.depth - helix.relief * Math.exp(-rim * rim)
      positions.push(side * (x + (width - inset) * Math.cos(angle)), y, z + (depth - inset) * Math.sin(angle))
      const shade = 1 - hollow.shadow * bowl
      colors.push(shade, shade * shade, shade * shade, 1)
    }
  }
  const mesh = closedRings(meshes, head, 'Ear', color, positions, sides, true)
  mesh.setVerticesData(VertexBuffer.ColorKind, colors)
  function fit(style: CrewAppearance['ears']) {
    const { width, height, sweep } = shapes[style ?? 'regular']
    const vertices: number[] = []
    const [cx, cy, cz] = center
    const components = 3
    for (let i = 0; i < positions.length; i += components) {
      const yIndex = i + 1
      const dy = positions[yIndex] - cy
      vertices.push(side * cx + (positions[i] - side * cx) * width + side * sweep * dy, cy + dy * height, cz + (positions[yIndex + 1] - cz) * width - sweep * dy)
    }
    mesh.setVerticesData(VertexBuffer.PositionKind, vertices)
    mesh.createNormals(false)
  }
  return { mesh, fit }
}
