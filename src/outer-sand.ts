import { soundings as s } from './worlds/starter/layout/soundings.ts'
import type { Material } from '@babylonjs/core/Materials/material'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { MeshFactory } from './island-meshes'
import { beachAttribute, beachAttributeSize, groundCoverAttribute } from './beach-material'
import { starterOcean } from './assets/geometry/starter-landscape'
import { shoreStations } from './worlds/starter/layout/terrain'
import { coastRadius } from './terrain'
import { bedNode } from './soundings'

// The original coast sits over these banks. Its higher surface wins the
// depth test just as it does in groundHeight. Never move a bank with the eye.
export function deepBed(meshes: MeshFactory, material: Material, seamDip: number) {
  const stride = s.tile + 1
  const faces: number[] = []
  for (let j = 0; j < s.tile; j++) for (let i = 0; i < s.tile; i++) {
    const k = j * stride + i
    faces.push(k, k + 1, k + stride + 1, k, k + stride + 1, k + stride)
  }
  function tile(x: number, z: number) {
    // No buried sea meshes on inland drives. Keep a generous margin
    // at the dry meadow edge before omitting an entire patch.
    const probes = s.tile / s.radius
    let inland = true
    for (let j = 0; j <= s.tile && inland; j += probes) for (let i = 0; i <= s.tile; i += probes) {
      if (coastRadius({ x: x * s.tile + i, z: z * s.tile + j }) >= shoreStations.meadowEdge.radius) inland = false
    }
    if (inland) return
    const pos: number[] = [], uv: number[] = [], tint: number[] = [], beach: number[] = [], cover: number[] = [], normals: number[] = []
    for (let j = 0; j < stride; j++) for (let i = 0; i < stride; i++) {
      const a = x * s.tile + i, b = z * s.tile + j
      const { y, rock, current } = bedNode(a, b)
      const dx = bedNode(a - 1, b).y - bedNode(a + 1, b).y
      const dz = bedNode(a, b - 1).y - bedNode(a, b + 1).y
      const up = s.sample + s.sample, norm = Math.hypot(dx, up, dz)
      normals.push(dx / norm, up / norm, dz / norm)
      pos.push(a, y - Math.max(0, seamDip - (y - shoreStations.seabed.y)), b)
      uv.push(a, b)
      tint.push(1 - current * s.hue, 1 - rock * s.hue, 1, 1)
      beach.push(1 - rock, rock, 1, rock)
      cover.push(0, 0, 0, 1)
    }
    const mesh = meshes.surface('Sounding', pos, faces, material, undefined, uv, normals)
    mesh.setVerticesData(VertexBuffer.ColorKind, tint)
    mesh.setVerticesData(beachAttribute, beach, false, beachAttributeSize)
    mesh.setVerticesData(groundCoverAttribute, cover, false, beachAttributeSize)
    mesh.freezeWorldMatrix()
    return mesh
  }
  const tiles = new Map<string, ReturnType<typeof tile>>()
  let previous = ''
  return () => {
    const eye = meshes.scene.activeCamera?.globalPosition
    if (!eye) return
    const x = Math.floor(eye.x / s.tile), z = Math.floor(eye.z / s.tile)
    const current = eye.y < starterOcean.bedTop ? x + '/' + z : ''
    if (previous === current) return
    previous = current
    const keep = new Set<string>()
    if (current) for (let i = x - s.radius; i <= x + s.radius; i++) for (let j = z - s.radius; j <= z + s.radius; j++) {
      const key = i + '/' + j
      keep.add(key)
      if (!tiles.has(key)) tiles.set(key, tile(i, j))
    }
    for (const [key, mesh] of tiles) if (!keep.has(key)) {
      mesh?.dispose()
      tiles.delete(key)
    }
  }
}
