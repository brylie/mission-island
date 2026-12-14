import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { Material } from '@babylonjs/core/Materials/material'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { MeshFactory } from '../island-meshes'
import { fullTurnRadians } from '../math/angles'
import { schoolingFishGeometry as body } from './geometry/fish'

const dimensions = 3
const sides = [-1, 1]
type Triple = readonly [number, number, number]

function loft() {
  const pos: number[] = [], indices: number[] = [], colors: number[] = []
  function point(x: number, y: number, z: number, dye: Triple) {
    pos.push(x, y, z)
    colors.push(...dye, 1)
    return pos.length / dimensions - 1
  }
  for (const sign of sides) {
    for (const [slice, [z, y, width, height]] of body.rings.entries()) {
      const shade = z === body.operculum.z ? body.operculum.shade : 1
      for (const [row, [dx, dy, r, g, b]] of body.sections.entries()) {
        const k = point(sign * dx * width, y + dy * height, z, [r * shade, g * shade, b * shade])
        const a = k - body.sections.length
        if (!row || !slice) continue
        if (sign > 0) indices.push(a - 1, k - 1, k, a - 1, k, a)
        else indices.push(a - 1, k, k - 1, a - 1, a, k)
      }
    }
    const e = body.eye
    for (const [x, radius, dye] of [[e.x, e.radius, body.gold], [e.x + e.inset, e.radius * e.ratio, body.pupil]] as const) {
      const center = point(sign * x, e.y, e.z, dye)
      for (let i = 0; i <= e.sides; i++) {
        const angle = fullTurnRadians * i / e.sides
        const k = point(sign * x, e.y + radius * Math.cos(angle), e.z + radius * Math.sin(angle), dye)
        if (i) indices.push(center, k - 1, k)
      }
    }
    indices.push(...body.flipper.map(([x, y, z]) => point(x * sign, y, z, body.fin)))
  }
  for (const fin of body.fins) {
    const start = pos.length / dimensions
    for (const [x, y, z] of fin) {
      const k = point(x, y, z, body.fin)
      if (k >= start + dimensions - 1) indices.push(start, k - 1, k)
    }
  }
  return { pos, colors, indices }
}
const shape = loft()

export function createSchoolFish(meshes: MeshFactory, paint: Material) {
  const mesh = meshes.surface('Schooling fish', shape.pos, shape.indices, paint)
  mesh.setVerticesData(VertexBuffer.ColorKind, shape.colors)
  return mesh
}

// Only the moving rear of the body flexes. Keep head and eyes together as the shoal turns.
export function tailStroke(mesh: Mesh) {
  const { sweep, pace, phase, length } = body.swim
  const buffer = new Float32Array(shape.pos)
  mesh.setVerticesData(VertexBuffer.PositionKind, buffer, true)
  const moving: { i: number, t: number }[] = []
  for (let i = 0; i < buffer.length; i += dimensions) {
    const t = -shape.pos[i + dimensions - 1] / length
    if (t > 0) moving.push({ i, t })
  }
  return (time: number) => {
    for (const { i, t } of moving) buffer[i] = shape.pos[i] + Math.sin(time * pace - t * phase) * sweep * t * t
    mesh.updateVerticesData(VertexBuffer.PositionKind, buffer)
  }
}
