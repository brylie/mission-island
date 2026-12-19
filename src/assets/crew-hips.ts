import { Color3 } from '@babylonjs/core/Maths/math.color.js'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js'
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import type { MeshFactory } from '../island-meshes.ts'
import { cut, patternHip } from './geometry/crew-clothing.ts'
import { crewHips as fit } from './geometry/crew-hips.ts'

const stride = 3
const zAxis = 2
const diameter = 2
const { sides, hip } = fit
const half = sides / diameter
const seam = half / diameter
const angles = Array.from({ length: sides }, (_, i) => (i - seam) * diameter * Math.PI / sides)
const curve = (x: number) => Math.sign(x) * Math.abs(x) ** fit.softness

// The two open tubes share the entire curved inseam. Their outer arcs
// form one waist ring, continued up to the shirt or swimsuit neckline.
export function hipPattern(swim: boolean) {
  const seat = swim ? fit.swimHip : hip
  const rest: number[] = [], indices: number[] = []
  const vertex = (x: number, y: number, z: number) => rest.push(x, y, z) / stride - 1
  const ring = (point: (cos: number, sin: number, i: number) => number) =>
    angles.map((angle, i) => point(Math.cos(angle), Math.sin(angle), i))
  function band(lower: number[], upper: number[], mirrored = false) {
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides
      const a = lower[i], b = lower[next], c = upper[i], d = upper[next]
      if (mirrored) indices.push(a, c, b, b, c, d)
      else indices.push(a, b, c, b, d, c)
    }
  }
  const crotch = ring((u, v, i) => {
    if (i > 0 && i < half) return -1
    return vertex(0, hip.y - hip.drop * Math.abs(u) ** hip.curve, seat.z + seat.depth * v)
  })
  const thighs = [-1, 1].map((side) => {
    const waist = ring((u, v, i) =>
      crotch[i] >= 0 ? crotch[i] : vertex(side * seat.width * u, hip.y, seat.z + seat.depth * v))
    const rows = (swim ? fit.suit : fit.twill).map(([y, x, z, width, depth, t]) => {
      // The first rows match the actual knee rig, including its nonuniform
      // pattern scaling. No torso or build scale belongs at the leg opening.
      const loop = ring((u, v) => vertex(
        side * (x + width * curve(u)) * cut.leg,
        y * cut.knee / cut.patternKnee,
        (z + depth * curve(v)) * cut.calf,
      ))
      return { t, loop, arc: Math.sin(Math.PI * t) }
    })
    for (let i = 0; i < rows.length; i++) band(rows[i].loop, rows[i + 1]?.loop ?? waist, side < 0)
    return { rows, waist }
  })
  const lower = [...thighs[1].waist.slice(0, half + 1), ...thighs[0].waist.slice(1, half).reverse()]
  return { rest, indices, thighs, vertex, ring, band, lower, swim }
}

// The two sections use different parents. Set the same outward normals
// on the boundary of the knee rig and on the moving opening above it.
const radial = angles.map((angle) => new Vector3(Math.cos(angle), 0, Math.sin(angle)))

export function thighRim(mesh: Mesh) {
  const normals = mesh.getVerticesData(VertexBuffer.NormalKind)!
  const start = normals.length - sides * stride
  for (let j = 0; j < sides; j++) radial[(j + seam) % sides].toArray(normals, start + j * stride)
  mesh.setVerticesData(VertexBuffer.NormalKind, normals)
  return mesh
}

type Pattern = ReturnType<typeof hipPattern>
type Leg = Pattern['thighs'][number]

// Work in the spine's local coordinates. The waist follows the torso while
// the two leg openings follow their hips, including lateral weight transfer.
function thighFit(root: TransformNode, leg: TransformNode, shape: Leg, side: number, rest: number[], positions: number[]) {
  const turn = Matrix.Identity(), point = Vector3.Zero()
  const { rows, waist } = shape
  function deform(inverse: Matrix) {
    Matrix.RotationYawPitchRollToRef(leg.rotation.y, leg.rotation.x, leg.rotation.z, turn)
    const seated = Math.max(0, Math.min(1, (root.rotation.x - leg.rotation.x) / hip.sitting))
    for (let k = 0; k < rows.length; k++) {
      const { loop, t, arc } = rows[k]
      for (let j = 0; j < sides; j++) {
        const i = loop[j] * stride, end = waist[j] * stride
        Vector3.TransformNormalFromFloatsToRef(rest[i], rest[i + 1], rest[i + zAxis], turn, point)
        point.addInPlace(leg.position).subtractInPlace(root.position)
        point.y -= patternHip
        Vector3.TransformNormalToRef(point, inverse, point)
        point.divideInPlace(root.scaling)
        point.y += patternHip
        // Ease the seat round the back of a lifted thigh while the front
        // folds towards the waist. Both effects vanish at either boundary.
        const back = (1 - radial[j].z) / diameter
        positions[i] = point.x + (rest[end] - point.x) * t
        positions[i + 1] = point.y + (rest[end + 1] - point.y) * t - arc * seated * back * hip.seat
        positions[i + zAxis] = point.z + (rest[end + zAxis] - point.z) * t - arc * seated * back * hip.sweep
      }
    }
  }
  function shade(inverse: Matrix, normals: number[]) {
    const rim = rows[1].loop
    for (let j = 0; j < sides; j++) {
      const n = radial[j]
      Vector3.TransformNormalFromFloatsToRef(side * n.x, 0, n.z, turn, point)
      Vector3.TransformNormalToRef(point, inverse, point)
      // Undo the inverse-transpose used to light the nonuniform spine.
      point.multiplyInPlace(root.scaling).normalize().toArray(normals, rim[j] * stride)
    }
  }
  return { deform, shade }
}

export function fittedHips(meshes: MeshFactory, root: TransformNode, legs: TransformNode[], color: string, name: string, pattern: Pattern) {
  const { rest, indices, thighs } = pattern
  const mesh = meshes.surface(name, rest, indices, color, root)
  meshes.shadows.addShadowCaster(mesh, false)
  const positions = rest.slice(), normals = Array.from(mesh.getVerticesData(VertexBuffer.NormalKind)!)
  mesh.setVerticesData(VertexBuffer.PositionKind, positions, true)
  mesh.setVerticesData(VertexBuffer.NormalKind, normals, true)
  const inverse = Matrix.Identity()
  const move = thighs.map((shape, i) => thighFit(root, legs[i], shape, i ? 1 : -1, rest, positions))
  const inputs = [root.rotation, root.position, root.scaling, legs[0].rotation, legs[0].position, legs[1].rotation, legs[1].position]
  const last = inputs.map(() => Vector3.Zero())
  function fitPose() {
    if (!mesh.isEnabled()) return
    let changed = false
    for (let i = 0; i < inputs.length; i++) {
      if (!last[i].equals(inputs[i])) changed = true
      last[i].copyFrom(inputs[i])
    }
    if (!changed) return
    Matrix.RotationYawPitchRollToRef(root.rotation.y, root.rotation.x, root.rotation.z, inverse)
    inverse.invert()
    for (let i = 0; i < move.length; i++) move[i].deform(inverse)
    VertexData.ComputeNormals(positions, indices, normals)
    if (!pattern.swim) for (let i = 0; i < move.length; i++) move[i].shade(inverse, normals)
    mesh.updateVerticesData(VertexBuffer.PositionKind, positions, true)
    mesh.updateVerticesData(VertexBuffer.NormalKind, normals)
  }
  return { mesh, fitPose }
}

export function createTrousers(meshes: MeshFactory, root: TransformNode, legs: TransformNode[], color: string) {
  const pattern = hipPattern(false)
  const { band, ring, vertex } = pattern
  let lower = pattern.lower
  for (const [y, width, depth, z] of fit.waist) {
    const upper = ring((u, v) => vertex(width * u, y, z + depth * v))
    band(lower, upper)
    lower = upper
  }
  const hips = fittedHips(meshes, root, legs, color, 'Waist and thighs', pattern)
  const { mesh } = hips
  // Purchased cuts carry trim and their ground colour as vertex dyes.
  // Match that lighting path across the join, including bright sunlight.
  function dye(fabric: string, stock: boolean) {
    mesh.material = meshes.paint(stock ? '#ffffff' : fabric)
    if (!stock) {
      if (mesh.isVerticesDataPresent(VertexBuffer.ColorKind)) mesh.removeVerticesData(VertexBuffer.ColorKind)
      return
    }
    const tone = Color3.FromHexString(fabric)
    const colours: number[] = []
    for (let i = 0; i < mesh.getTotalVertices(); i++) colours.push(tone.r, tone.g, tone.b, 1)
    mesh.setVerticesData(VertexBuffer.ColorKind, colours)
  }
  return { ...hips, dye }
}
