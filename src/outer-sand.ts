import type { Material } from '@babylonjs/core/Materials/material'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { MeshFactory } from './island-meshes'
import { beachAttribute, beachAttributeSize, groundCoverAttribute } from './beach-material'
import { starterOcean } from './assets/geometry/starter-landscape'
import { shoreStations } from './worlds/starter/layout/terrain'

// The old landscape stopped at the last shoal ring. Swimmers can see
// beyond it now. Close the bottom at the host's sea floor, including
// the fully submerged Highwood tiles skipped by the land renderer.
export function deepBed(meshes: MeshFactory, material: Material, seamDip: number) {
  const r = starterOcean.outerBed, h = shoreStations.seabed.y - seamDip
  const mesh = meshes.surface('Outer sand', [-r, h, -r, r, h, -r, r, h, r, -r, h, r], [...starterOcean.triangles], material, undefined, [-r, -r, r, -r, r, r, -r, r])
  const corners = Array.from({ length: mesh.getTotalVertices() })
  mesh.setVerticesData(VertexBuffer.ColorKind, corners.flatMap(() => [1, 1, 1, 1]))
  mesh.setVerticesData(beachAttribute, corners.flatMap(() => [1, 0, 1, 0]), false, beachAttributeSize)
  mesh.setVerticesData(groundCoverAttribute, corners.flatMap(() => [0, 0, 0, 1]), false, beachAttributeSize)
  // A local pair of triangles closes both the coast ring and missing
  // drowned tiles. Beach grain, ripples and sun shafts use world metres.
  return () => {
    const eye = meshes.scene.activeCamera?.globalPosition
    mesh.setEnabled(Boolean(eye && eye.y < starterOcean.bedTop))
    if (eye) mesh.position.set(eye.x, 0, eye.z)
  }
}
