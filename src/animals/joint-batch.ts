import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'

const rgba = 4
const white = '#ffffff'

// Run before parenting a joint. Bake each pigment into the vertices and
// merge shapes that always move together. Fans keep their two-sided paint.
export function batchJoint(m: MeshFactory, node: TransformNode) {
  const members = node.getChildMeshes(true).filter((mesh): mesh is Mesh => mesh instanceof Mesh && mesh.material instanceof StandardMaterial && mesh.material.backFaceCulling)
  if (members.length <= 1) return
  const pigment: number[] = []
  for (const mesh of members) {
    const { r, g, b } = (mesh.material as StandardMaterial).diffuseColor
    for (let vertex = 0; vertex < mesh.getTotalVertices(); vertex++) pigment.push(r, g, b, 1)
    // The swept shapes have no UVs and the solid paint never samples them.
    mesh.removeVerticesData(VertexBuffer.UVKind)
    m.shadows.removeShadowCaster(mesh, false)
  }
  const combined = Mesh.MergeMeshes(members, true, true)!
  combined.name = node.name + ' plumage and coat'
  combined.setVerticesData(VertexBuffer.ColorKind, pigment, false, rgba)
  combined.material = m.paint(white)
  combined.receiveShadows = true
  combined.parent = node
  m.shadows.addShadowCaster(combined, false)
}
