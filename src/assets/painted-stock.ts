import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { createIslandMaterial } from '../materials'

// Give the scenery batcher one material per set of painted objects, even
// where every jar has its own dye. Leave grain and stitched motifs intact.
export function paintedStock(root: TransformNode) {
  const paint = createIslandMaterial(root.getScene(), root.name, '#ffffff')
  paint.linkEmissiveWithDiffuse = true
  const rgba = 4
  const uv = 2
  for (const mesh of root.getChildMeshes()) {
    if (!(mesh instanceof Mesh) || !(mesh.material instanceof StandardMaterial)) continue
    const old = mesh.material
    if (old.diffuseTexture || !old.emissiveColor.equalsFloats(0, 0, 0)) continue
    // Tailored panels carry their own vertex dye. Give the otherwise plain
    // surfaces matching streams so they can be joined in the same draw.
    if (!mesh.isVerticesDataPresent(VertexBuffer.UVKind)) mesh.setVerticesData(VertexBuffer.UVKind, new Float32Array(mesh.getTotalVertices() * uv))
    if (mesh.isVerticesDataPresent(VertexBuffer.ColorKind)) {
      if (old.diffuseColor.equalsFloats(1, 1, 1)) mesh.material = paint
      continue
    }
    const { r, g, b } = old.diffuseColor
    const colors = new Float32Array(mesh.getTotalVertices() * rgba)
    const color = [r, g, b, 1]
    for (let i = 0; i < colors.length; i += rgba) colors.set(color, i)
    mesh.setVerticesData(VertexBuffer.ColorKind, colors)
    mesh.material = paint
  }
  return paint
}
