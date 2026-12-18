import '@babylonjs/core/Meshes/instancedMesh'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'

// Keep each copy separately culled and identifiable in playtest marks. Babylon
// copies the source's local transform, so callers set absolute scales.
export function siblingInstance(source: Mesh) {
  const mesh = source.createInstance(source.name)
  mesh.isPickable = source.isPickable
  return mesh
}
