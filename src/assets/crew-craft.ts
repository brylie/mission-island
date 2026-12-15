import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { craft } from './geometry/crew-craft'

const stride = 3
const zIndex = 2
const halves = 2
const eachSide = [-1, 1]

const palm = craft.palm
const smallChange = 0.002
const wrapStart = palm.web
type Digit = readonly [number, number, number, number, number, number, number?]

// Sweep a soft pad out of the web in each column. The seam goes under
// the palm, so neither the fingerprint nor the back shows a cut end.
function contours(side: number, grip: number) {
  const vertices: number[] = [], indices: number[] = []
  const n = palm.sections
  function ray(rows: readonly Digit[], z = 0, length = 1, spread = 0, size = 1) {
    const start = vertices.length / stride
    const path = rows.map(([x, y, heldX, heldY, w, d, depth]) => ({
      x: x + spread + (heldX - x) * grip,
      y: wrapStart + (y - wrapStart) * length + (heldY - y) * grip * length,
      z: depth ?? z,
      w: w * size,
      d: d * size,
    }))
    for (const [k, p] of path.entries()) {
      const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)]
      const angle = Math.atan2(b.x - a.x, a.y - b.y)
      const row = start + k * n
      for (let j = 0; j < n; j++) {
        const theta = j * halves * Math.PI / n
        const across = p.w * Math.cos(theta)
        vertices.push(side * (p.x + Math.cos(angle) * across), p.y + Math.sin(angle) * across, p.z + p.d * Math.sin(theta))
        const here = row + j, next = row + (j + 1) % n
        if (k) indices.push(here - n, here, next - n, next - n, here, next)
      }
    }
    const last = start + n * (path.length - 1)
    for (let j = 1; j < n - 1; j++) indices.push(start, start + j, start + j + 1, last, last + j + 1, last + j)
  }
  for (const finger of palm.fingers) ray(palm.pad, ...finger)
  ray(palm.thumb)
  if (side < 0) indices.reverse()
  return { vertices, indices }
}

export function fingerPose(meshes: MeshFactory, hand: TransformNode, side: number, skin: string) {
  const open = contours(side, 0), fist = contours(side, 1)
  const { indices } = open
  const mesh = meshes.surface('Fingers and thumb', open.vertices, indices, skin, hand)
  meshes.shadows.addShadowCaster(mesh, false)
  const positions = open.vertices.slice(), normals = Array.from(mesh.getVerticesData(VertexBuffer.NormalKind)!)
  mesh.setVerticesData(VertexBuffer.PositionKind, positions, true)
  mesh.setVerticesData(VertexBuffer.NormalKind, normals, true)
  let amount = 0
  function curl(target: number, blend: number) {
    if (Math.abs(target - amount) < smallChange) return
    amount += (target - amount) * blend
    for (let i = 0; i < positions.length; i++) positions[i] = open.vertices[i] + (fist.vertices[i] - open.vertices[i]) * amount
    VertexData.ComputeNormals(positions, indices, normals)
    mesh.updateVerticesData(VertexBuffer.PositionKind, positions, true)
    mesh.updateVerticesData(VertexBuffer.NormalKind, normals)
  }
  return { mesh, curl }
}

export function waxedBoot(mesh: Mesh) {
  const b = craft.boot
  const rest = mesh.getVerticesData(VertexBuffer.PositionKind)!
  const colours: number[] = []
  for (let i = 0; i < rest.length; i += stride) {
    const y = rest[i + 1], z = rest[i + zIndex]
    const tint = y < b.welt ? b.edge : z > b.scuff ? b.worn : z < b.heel ? b.seam : b.warm
    colours.push(...tint, 1)
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colours)
}

export function bootLacing(meshes: MeshFactory, leg: TransformNode, side: number) {
  const b = craft.boot
  const points: number[] = [], indices: number[] = []
  for (const [y, z, width, radius] of b.laces) {
    let previous: number | undefined
    for (const cross of b.stitches) {
      const current = points.length / stride
      for (const edge of eachSide) {
        points.push(b.x * side + cross * width, y + edge * radius, z - b.bow * cross * cross - b.rise * radius * edge)
      }
      if (previous !== undefined) indices.push(previous, previous + 1, current, previous + 1, current + 1, current)
      previous = current
    }
  }
  return meshes.surface('Waxed laces', points, indices, b.leather, leg)
}
