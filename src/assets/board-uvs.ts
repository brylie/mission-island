import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'

const stride = 3
const zOffset = 2

// Print directly on the solid board. Read local -Z on approach and +Z on return.
// The four narrow edges sample the unlettered corner of the sheet.
export function boardUVs(board: Mesh, row = 0, rows = 1, columns = 1) {
  const points = board.getVerticesData(VertexBuffer.PositionKind)!
  const normals = board.getVerticesData(VertexBuffer.NormalKind)!
  const uv = []
  for (let i = 0; i < points.length; i += stride) {
    const side = normals[i + zOffset]
    if (!side) uv.push(0, 0)
    else {
      const column = side < 0 ? 0 : columns - 1
      const u = points[i] * side < 0 ? 1 : 0
      const v = points[i + 1] > 0 ? 0 : 1
      uv.push((column + u) / columns, 1 - (row + v) / rows)
    }
  }
  board.setVerticesData(VertexBuffer.UVKind, uv)
}
