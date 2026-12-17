import { wristNormals } from './crew-wrist'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { handSurface } from './crew-hand'
import { craft } from './geometry/crew-craft'

const stride = 3
const zIndex = 2
const eachSide = [-1, 1]

const smallChange = 0.002

export function fingerPose(meshes: MeshFactory, hand: TransformNode, side: number, skin: string) {
  const { vertices, indices, pose } = handSurface(side)
  const mesh = meshes.surface('Fingers and thumb', vertices, indices, skin, hand)
  meshes.shadows.addShadowCaster(mesh, false)
  const normals = Array.from(mesh.getVerticesData(VertexBuffer.NormalKind)!)
  const wrist = wristNormals(side)
  wrist(vertices, normals)
  mesh.setVerticesData(VertexBuffer.PositionKind, vertices, true)
  mesh.setVerticesData(VertexBuffer.NormalKind, normals, true)
  let amount = 0, fan = 0, index = 0, roll = 0, flex = 0
  function curl(target: number, blend: number, spread = 0, point = 0, turn = 0, bend = 0) {
    if (Math.max(Math.abs(target - amount), Math.abs(spread - fan), Math.abs(point - index), Math.abs(turn - roll), Math.abs(bend - flex)) < smallChange) return
    amount += (target - amount) * blend
    fan += (spread - fan) * blend
    index += (point - index) * blend
    roll += (turn - roll) * blend
    flex += (bend - flex) * blend
    pose(amount, fan, index, roll, flex)
    VertexData.ComputeNormals(vertices, indices, normals)
    wrist(vertices, normals)
    mesh.updateVerticesData(VertexBuffer.PositionKind, vertices, true)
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
