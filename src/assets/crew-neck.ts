import { Bone } from '@babylonjs/core/Bones/bone.js'
import { Skeleton } from '@babylonjs/core/Bones/skeleton.js'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { smoothstep } from '../math/smoothstep.ts'
import { crewExposedSkin, cut } from './geometry/crew-clothing.ts'
import { crewHeadFit } from './geometry/crew-face.ts'
import { salon } from './geometry/salon.ts'

const components = 3
const influences = 2

// Bind to the neutral head in torso space. The actual fitting node drives
// the upper rings, including its response to stature, build and face shape.
export function rigCrewNeck(head: TransformNode, variants: Mesh[]) {
  const skeleton = new Skeleton('Neck', 'neck-' + head.uniqueId, head.getScene())
  const collar = new Bone('Collarbone', skeleton)
  const [x, y, z] = crewHeadFit.scale
  const scale = new Vector3(x / cut.width, y / salon.stature.medium, z / cut.depth)
  const rest = Matrix.Compose(scale, Quaternion.Identity(), Vector3.FromArray(crewHeadFit.position))
  const skull = new Bone('Base of skull', skeleton, collar, rest)
  skull.linkTransformNode(head)
  for (const mesh of variants) bindThroat(mesh, skeleton)
  head.onDisposeObservable.addOnce(() => skeleton.dispose())
}

function bindThroat(mesh: Mesh, skeleton: Skeleton) {
  const { bend, shade } = crewExposedSkin
  const vertices = mesh.getVerticesData(VertexBuffer.PositionKind)!
  const indices: number[] = [], weights: number[] = [], colors: number[] = []
  for (let i = 1; i < vertices.length; i += components) {
    const lift = smoothstep((vertices[i] - bend.collar) / (bend.skull - bend.collar))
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
  mesh.receiveShadows = false
  mesh.setVerticesData(VertexBuffer.ColorKind, colors)
  mesh.setVerticesData(VertexBuffer.MatricesIndicesKind, indices)
  mesh.setVerticesData(VertexBuffer.MatricesWeightsKind, weights)
  mesh.numBoneInfluencers = influences
  mesh.skeleton = skeleton
}
