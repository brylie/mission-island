import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { CrewAppearance } from '../crew-appearance'
import type { MeshFactory } from '../island-meshes'
import { createIslandMaterial } from '../materials'
import { sweptDetail, type SweepPoint } from './crew-shapes'
import { frameFit } from './frame-fit'
import { salon as s } from './geometry/salon'

const front = [0, 0, 1] as const
const up = [0, 1, 0] as const

export function spectacles(m: MeshFactory, parent: TransformNode, a: CrewAppearance) {
  const g = new TransformNode('Optician', m.scene)
  g.parent = parent
  const { rim, y, z, radius, color, lens, mono, inner, seat, edge } = frameFit(a)
  const glass = createIslandMaterial(m.scene, 'Polished glass', s.tint[lens])
  glass.alpha = lens === 'clear' ? s.glass.clear : s.glass.tinted
  glass.backFaceCulling = false
  glass.specularColor.set(...s.glass.highlight)
  glass.specularPower = s.glass.shine
  g.onDisposeObservable.addOnce(() => glass.dispose())
  for (const side of mono ? [1] : [-1, 1]) {
    const path: SweepPoint[] = [], triangles: number[] = []
    const points = [side * s.cx, y, z + s.glass.curve]
    const tones = [1, 1, 1, 1]
    for (const [i, { px, py, offset, v }] of rim.entries()) {
      path.push([side * px, py, z - offset, radius, radius])
      points.push(side * px, py, z - offset)
      tones.push(1, 1, 1, 1 + s.glass.gleam * v)
      triangles.push(0, 1 + (i + 1) % s.ring, i + 1)
    }
    path.push(path[0])
    sweptDetail(m, g, 'Enamel rim', color, path, front, s.sides)
    if (side < 0) triangles.reverse()
    const pane = m.surface('Lens', points, triangles, glass, g)
    pane.setVerticesData(VertexBuffer.ColorKind, tones)
    pane.hasVertexAlpha = true
    const [x0, y0, z0] = path[0]
    m.sphere(x0, y0, z0 + radius, s.pin, s.pin, s.pin, s.glint, g, false, s.sides)
    if (!mono) sweptDetail(m, g, 'Swept temple', color, [[x0, y0, z0, radius, radius], ...s.bow.map(([x, h, d, w, r]): SweepPoint => [x * side, h, d, w, r])], up, s.sides)
  }
  if (!mono) {
    sweptDetail(m, g, 'Saddle bridge', color, [[-inner, y, edge, radius, radius], [0, y + s.arch, seat, radius, radius], [inner, y, edge, radius, radius]], front, s.sides)
  }
  for (const mesh of g.getChildMeshes()) mesh.receiveShadows = false
  return g
}
