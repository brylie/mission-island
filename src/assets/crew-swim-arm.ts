import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { garment } from './crew-shapes'

import { crewArmClothing } from './geometry/crew-clothing'
import { smoothstep } from '../math/smoothstep'
import { craft } from './geometry/crew-craft'
import { swimShoulder } from './geometry/crew-swim-arm'

type Profile = Parameters<typeof garment>[4]

const coordinatesPerVertex = 3
const depthCoordinate = 2

// Cubic Hermite basis and its derivative for the shoulder centerline.
const endpointCubicWeight = 2
const endpointSquareWeight = 3
const tangentSquareWeight = 2
const endpointDerivativeWeight = 6
const tangentDerivativeWeight = 3
const entryTangentDerivativeWeight = 4
const exitTangentDerivativeWeight = 2

export function createSwimArm(meshes: MeshFactory, root: TransformNode, arm: TransformNode, side: number, color: string, forearm: Profile, fabric?: Profile, hand?: TransformNode) {
  // The inner rings stay inside the trunk. Successive rings turn with the arm,
  // keeping the shoulder and upper arm a continuous surface through the stroke.
  const { rings } = swimShoulder
  const sides = fabric ? swimShoulder.sides : craft.palm.sides
  const neck = fabric ? swimShoulder.canvas : swimShoulder.entry
  const shoulder: Profile = (fabric ?? rings).map(([y, x, z, halfWidth, halfDepth]) => [y, side * x, z, halfWidth, halfDepth])
  const profile: Profile = [...forearm, ...shoulder]
  const mesh = garment(meshes, root, fabric ? 'Set-in shirt sleeve' : 'Continuous swim shoulder and arm', color, profile, swimShoulder.softness, sides)
  mesh.position.copyFrom(arm.position)
  const rest = mesh.getVerticesData(VertexBuffer.PositionKind)!
  const positions = Array.from(rest), normals = Array.from(mesh.getVerticesData(VertexBuffer.NormalKind)!)
  const indices = mesh.getIndices()!
  mesh.setVerticesData(VertexBuffer.PositionKind, positions, true)
  mesh.setVerticesData(VertexBuffer.NormalKind, normals, true)
  const matrix = Matrix.Identity(), point = Vector3.Zero()
  const center = Vector3.Zero(), across = Vector3.Zero(), depth = Vector3.Zero(), tangent = Vector3.Zero()
  const exit = Vector3.Zero(), exitTangent = Vector3.Zero()
  const [endY, endX, endZ] = profile[forearm.length]
  const [startY, startX, startZ] = profile[profile.length - 1]
  const entry = new Vector3(startX - side * neck.sideShift, startY - neck.drop, startZ)
  const entryTangent = new Vector3(side * neck.tangent[0], neck.tangent[1], neck.tangent[2])
  const travel = profile.map(([y]) => Math.min(1, (startY - y) / (startY - endY)))
  const advance = Vector3.Zero()
  let lastX = NaN, lastYaw = NaN, lastZ = NaN, lastBend = NaN
  const joint = crewArmClothing.elbow
  const bendBand = 0.102
  const bendWeight = profile.map(([y]) => smoothstep((joint.y - y) / bendBand))

  function fitBridge(first: number, ring: number, t: number, pitch: number, yaw: number, roll: number) {
    // A single curve sets the shoulder line. Orient its sections to the curve
    // so raising the arm cannot fold the skin back into a wavy silhouette.
    const t2 = t * t, t3 = t2 * t
    entry.scaleToRef(endpointCubicWeight * t3 - endpointSquareWeight * t2 + 1, center)
    entryTangent.scaleAndAddToRef(t3 - tangentSquareWeight * t2 + t, center)
    exit.scaleAndAddToRef(-endpointCubicWeight * t3 + endpointSquareWeight * t2, center)
    exitTangent.scaleAndAddToRef(t3 - t2, center)
    entry.scaleToRef(endpointDerivativeWeight * t2 - endpointDerivativeWeight * t, tangent)
    entryTangent.scaleAndAddToRef(tangentDerivativeWeight * t2 - entryTangentDerivativeWeight * t + 1, tangent)
    exit.scaleAndAddToRef(-endpointDerivativeWeight * t2 + endpointDerivativeWeight * t, tangent)
    exitTangent.scaleAndAddToRef(tangentDerivativeWeight * t2 - exitTangentDerivativeWeight * t, tangent)
    tangent.normalize()
    Matrix.RotationYawPitchRollToRef(yaw * t, pitch * t, roll * t, matrix)
    Vector3.TransformNormalFromFloatsToRef(0, 0, 1, matrix, depth)
    Vector3.CrossToRef(depth, tangent, across).normalize()
    Vector3.CrossToRef(tangent, across, depth)
    const [, x, z] = profile[ring]
    for (let i = first; i < first + sides * coordinatesPerVertex; i += coordinatesPerVertex) {
      point.copyFrom(center)
      across.scaleAndAddToRef(rest[i] - x, point)
      depth.scaleAndAddToRef(rest[i + depthCoordinate] - z, point)
      point.toArray(positions, i)
    }
  }

  function fitPose() {
    const { x, y: yaw, z } = arm.rotation
    const bend = hand?.rotation.x ?? 0
    if (!mesh.isEnabled() || (arm.position.x === mesh.position.x + advance.x && arm.position.y === mesh.position.y + advance.y && arm.position.z === mesh.position.z + advance.z && x === lastX && yaw === lastYaw && z === lastZ && bend === lastBend)) return
    arm.position.subtractToRef(mesh.position, advance)
    lastX = x
    lastYaw = yaw
    lastZ = z
    lastBend = bend
    Matrix.RotationYawPitchRollToRef(yaw, x, z, matrix)
    Vector3.TransformCoordinatesFromFloatsToRef(endX, endY, endZ, matrix, exit)
    exit.addInPlace(advance)
    Vector3.TransformNormalFromFloatsToRef(0, swimShoulder.exitTangentY, 0, matrix, exitTangent)
    const width = sides * coordinatesPerVertex
    for (let ring = 0; ring <= forearm.length; ring++) {
      const angle = bend * bendWeight[ring]
      const sin = Math.sin(angle), cos = Math.cos(angle)
      for (let i = ring * width; i < (ring + 1) * width; i += coordinatesPerVertex) {
        const y = rest[i + 1] - joint.y, z = rest[i + depthCoordinate] - joint.z
        Vector3.TransformCoordinatesFromFloatsToRef(rest[i], joint.y + y * cos - z * sin, joint.z + z * cos + y * sin, matrix, point)
        point.addInPlace(advance).toArray(positions, i)
      }
    }
    for (let ring = forearm.length + 1; ring < profile.length; ring++) {
      fitBridge(ring * sides * coordinatesPerVertex, ring, travel[ring], x, yaw, z)
    }
    VertexData.ComputeNormals(positions, indices, normals)
    mesh.updateVerticesData(VertexBuffer.PositionKind, positions, true)
    mesh.updateVerticesData(VertexBuffer.NormalKind, normals)
  }
  return { mesh, fitPose }
}
