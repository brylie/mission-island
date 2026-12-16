import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { addPad, addTube, emptyMesh, type Rgb, type Vec3 } from './trees/tree-mesh'

const rings = 4
const segments = 9
const sides = 8
const half = 0.5
const buried = 0.61
const rough = 0.093
type Stem = readonly [number, number, number, number]

export function fieldMesh(random: () => number) {
  const mesh = emptyMesh()
  const jitter = () => rough * (random() - half)
  function pad(center: Vec3, radius: Vec3, tint: Rgb, angle = 0) {
    const start = mesh.positions.length
    addPad(mesh, { center: [0, 0, 0], radius, rings, segments, flatten: 0, jitter, color: (t) => {
      const gain = buried + (1 - buried) * (t + 1) * half + jitter()
      const [r, g, b] = tint
      return [r * gain, g * gain, b * gain]
    } })
    const p = mesh.positions
    const stride = 3
    for (let i = start; i < p.length; i += stride) {
      const j = i + stride - 1
      const x = p[i], z = p[j]
      p[i] = center[0] + x * Math.cos(angle) - z * Math.sin(angle)
      p[i + 1] += center[1]
      p[j] = center[2] + x * Math.sin(angle) + z * Math.cos(angle)
    }
  }
  function tube(points: readonly Stem[], base: Rgb, top: Rgb = base, split = 0) {
    addTube(mesh, points.map(([x, y, z, radius]) => ({ point: [x, y, z], radius })), {
      sides,
      cap: { rise: () => random() * split, color: top },
      roughness: jitter,
      color: () => random() < half ? base : top,
    })
  }
  // Separate corners leave a crisp arris on boards and chipped stone.
  function quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, tint: Rgb) {
    const stride = 3
    const opposite = 2
    const first = mesh.positions.length / stride
    for (const vertex of c === d ? [a, b, c] : [a, b, c, d]) {
      mesh.positions.push(...vertex)
      mesh.colors.push(...tint, 1)
    }
    mesh.indices.push(first, first + 1, first + opposite)
    if (c !== d) mesh.indices.push(first, first + opposite, first + stride)
  }
  function draw(m: MeshFactory, root: TransformNode, name: string) {
    const part = m.surface(name, mesh.positions, mesh.indices, '#ffffff', root)
    part.setVerticesData(VertexBuffer.ColorKind, mesh.colors)
    return part
  }
  return { pad, tube, quad, draw }
}
