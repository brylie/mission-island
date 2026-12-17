import { cut, patternHip, rise } from './geometry/crew-clothing.ts'
import { Bone } from '@babylonjs/core/Bones/bone.js'
import { Skeleton } from '@babylonjs/core/Bones/skeleton.js'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import { Axis, Space } from '@babylonjs/core/Maths/math.axis.js'
import { Matrix } from '@babylonjs/core/Maths/math.vector.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { shin as calf, thigh as upper } from './crew-stride.ts'
import { smoothstep } from '../math/smoothstep.ts'

// All leg garments are authored in the hip's local space. The same knee bends
// bare calves and trouser cloth, while shoes below the joint remain rigid.
const height = -upper
const ankle = patternHip - cut.ankle
const calfSpan = ankle - cut.patternKnee
const ankleStart = -0.53
const ankleSpan = 0.044
const blendHalfSpan = 0.078
const backDepth = 0.082
const backEase = 0.041
const halves = 2
const verticesStride = 3
const bendTolerance = 0.00001
const legBoneInfluences = 2
const ankleIndex = 2

export function rigCrewKnee(hip: TransformNode) {
  const skeleton = new Skeleton('Leg', `crew-leg-${hip.uniqueId}`, hip.getScene())
  const thigh = new Bone('Thigh', skeleton)
  const shin = new Bone('Shin', skeleton, thigh, Matrix.Translation(0, height, 0))
  const foot = new Bone('Foot', skeleton, shin, Matrix.Translation(0, -calf, 0))
  for (const mesh of hip.getChildMeshes(true)) {
    if (mesh instanceof Mesh) bindLegMesh(mesh, skeleton)
  }
  hip.onDisposeObservable.addOnce(() => skeleton.dispose())
  let angle = 0, tilt = 0
  function bend(target: number, blend: number, ankle = 0) {
    const next = angle + (target - angle) * blend
    const roll = tilt + (ankle - tilt) * blend
    if (Math.abs(next - angle) >= bendTolerance) {
      angle = next
      shin.setAxisAngle(Axis.X, angle, Space.LOCAL)
    }
    if (Math.abs(roll - tilt) >= bendTolerance) {
      tilt = roll
      foot.setAxisAngle(Axis.X, tilt, Space.LOCAL)
    }
  }
  return { bend, skeleton }
}

export function bindLegMesh(mesh: Mesh, skeleton: Skeleton) {
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind, true, true)!
  const indices: number[] = [], weights: number[] = []
  for (let i = 1; i < positions.length; i += verticesStride) {
    const distance = -positions[i]
    // Remap the flat pattern once before skinning. The boot stays rigid,
    // the knee folds at its new height, and all garments retain the same weights.
    const extra = distance < cut.patternKnee
      ? Math.max(0, distance) * (upper / cut.patternKnee - 1)
      : rise - Math.max(0, ankle - distance) * (calf / calfSpan - 1)
    positions[i] -= extra
    positions[i - 1] *= cut.leg
    positions[i + 1] *= cut.calf
    if (-distance < ankleStart) {
      const roll = smoothstep((ankleStart + distance) / ankleSpan)
      indices.push(1, ankleIndex, 0, 0)
      weights.push(1 - roll, roll, 0, 0)
      continue
    }
    // The compressed side needs a longer transition. With the same narrow
    // band front and back the calf folds through itself on a deep bend.
    const span = blendHalfSpan + backEase * smoothstep(-positions[i + 1] / backDepth)
    const flex = smoothstep((height + span - positions[i]) / (halves * span))
    indices.push(0, 1, 0, 0)
    weights.push(1 - flex, flex, 0, 0)
  }
  mesh.setVerticesData(VertexBuffer.PositionKind, positions)
  mesh.setVerticesData(VertexBuffer.MatricesIndicesKind, indices)
  mesh.setVerticesData(VertexBuffer.MatricesWeightsKind, weights)
  mesh.numBoneInfluencers = legBoneInfluences
  mesh.skeleton = skeleton
}
