import { Bone } from '@babylonjs/core/Bones/bone.js'
import { Skeleton } from '@babylonjs/core/Bones/skeleton.js'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { smoothstep } from '../math/smoothstep.ts'
import { crewExposedSkin, cut } from './geometry/crew-clothing.ts'
import { crewFace, crewHeadFit } from './geometry/crew-face.ts'
import { salon } from './geometry/salon.ts'

const components = 3
const influences = 2, rgba = 4
const { nape } = crewFace
const [x, y, z] = crewHeadFit.scale
const scale = new Vector3(x / cut.width, y / salon.stature.medium, z / cut.depth)
const origin = Vector3.FromArray(crewHeadFit.position)

// Give both surfaces the same light response in a narrow strip where
// they overlap. Work in head space so the strip rises toward the ears
// and rolls under the chin, leaving the chin itself and cheeks untouched.
export function blendJaw(positions: ArrayLike<number>, normals: Float32Array, colors: number[], throat = false) {
  const point = new Vector3(), normal = new Vector3()
  for (let i = 0, c = 0; i < positions.length; i += components, c += rgba) {
    Vector3.FromArrayToRef(positions, i, point)
    if (throat) point.subtractInPlace(origin).divideInPlace(scale)
    const { x, y, z } = point
    const level = nape.rise - z * (nape.slope - z * nape.curve)
    const weight = smoothstep(1 - (Math.abs(y - level) - nape.seam) / nape.feather)
      * smoothstep((nape.chin - z) / (nape.chin - nape.jaw))
    if (!weight) continue
    const radius = Math.hypot(x, z)
    normal.set(x, -radius * (nape.down + nape.turn * z), z)
    if (throat) normal.divideInPlace(scale)
    normal.normalize()
    const j = i + 1, k = j + 1
    normal.set(
      normals[i] + weight * (normal.x - normals[i]),
      normals[j] + weight * (normal.y - normals[j]),
      normals[k] + weight * (normal.z - normals[k]),
    ).normalize().toArray(normals, i)
    const shade = 1 - nape.shadow - nape.warmth * z / nape.jaw
    for (let channel = 0; channel < components; channel++) {
      const target = channel ? shade - nape.warmth : shade
      colors[c + channel] += weight * (target - colors[c + channel])
    }
  }
}

// Sweep a soft ridge from the front of the collar toward each ear.
// Keep the neckline and the top ring embedded in the skull unchanged.
function sweepNape(mesh: Mesh) {
  const vertices = mesh.getVerticesData(VertexBuffer.PositionKind)!
  const top = crewExposedSkin.neck.at(-1)![0]
  for (let i = 0; i < vertices.length; i += components) {
    const j = i + 1, k = j + 1
    const lift = smoothstep((vertices[j] - nape.root) / (nape.arc - nape.root))
    const fall = smoothstep((top - vertices[j]) / (top - nape.arc))
    const arc = lift * fall
    const line = nape.path * (1 - lift)
    const offset = (vertices[k] - line) / nape.band
    const ridge = Math.exp(-offset * offset)
    vertices[i] += arc * (nape.wide + nape.muscle * ridge) * vertices[i] / crewExposedSkin.shade.front
    vertices[k] -= arc * nape.back * smoothstep(1 - vertices[k] / crewExposedSkin.shade.front)
  }
  mesh.setVerticesData(VertexBuffer.PositionKind, vertices)
  mesh.createNormals(false)
  return vertices
}

// Bind to the neutral head in torso space. The actual fitting node drives
// the upper rings, including its response to stature, build and face shape.
export function rigCrewNeck(head: TransformNode, variants: Mesh[]) {
  const skeleton = new Skeleton('Neck', 'neck-' + head.uniqueId, head.getScene())
  const collar = new Bone('Collarbone', skeleton)
  const rest = Matrix.Compose(scale, Quaternion.Identity(), origin)
  const skull = new Bone('Base of skull', skeleton, collar, rest)
  skull.linkTransformNode(head)
  for (const mesh of variants) bindThroat(mesh, skeleton)
  head.onDisposeObservable.addOnce(() => skeleton.dispose())
}

function bindThroat(mesh: Mesh, skeleton: Skeleton) {
  const { bend, shade } = crewExposedSkin
  const vertices = sweepNape(mesh)
  const indices: number[] = [], weights: number[] = [], colors: number[] = []
  for (let i = 1; i < vertices.length; i += components) {
    const lift = smoothstep((vertices[i] - bend.collar) / (nape.arc - bend.collar))
    indices.push(0, 1, 0, 0)
    weights.push(1 - lift, lift, 0, 0)
    // Let the shade beneath the jaw fall away before the collar, without
    // stamping a sharp moving shadow edge across the throat.
    const blend = smoothstep((vertices[i] - shade.start) / (shade.end - shade.start))
    const front = smoothstep((vertices[i + 1] + shade.front) / (shade.front + shade.front))
    const value = 1 - blend * (shade.nape + front * (shade.occlusion - shade.nape))
    const warm = value - blend * shade.warmth
    colors.push(value, warm, warm, 1)
  }
  const normals = Float32Array.from(mesh.getVerticesData(VertexBuffer.NormalKind)!)
  blendJaw(vertices, normals, colors, true)
  mesh.setVerticesData(VertexBuffer.NormalKind, normals)
  mesh.receiveShadows = false
  mesh.setVerticesData(VertexBuffer.ColorKind, colors)
  mesh.setVerticesData(VertexBuffer.MatricesIndicesKind, indices)
  mesh.setVerticesData(VertexBuffer.MatricesWeightsKind, weights)
  mesh.numBoneInfluencers = influences
  mesh.skeleton = skeleton
}
