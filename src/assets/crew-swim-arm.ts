import { wristNormals } from './crew-wrist.ts'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import type { MeshFactory } from '../island-meshes.ts'
import { garment } from './crew-shapes.ts'

import { crewArmClothing } from './geometry/crew-clothing.ts'
import { armFullness, shoulderBreadth } from './crew-shoulder.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { craft } from './geometry/crew-craft.ts'
import { swimShoulder } from './geometry/crew-swim-arm.ts'

type Profile = Parameters<typeof garment>[4]

const coordinatesPerVertex = 3
const depthCoordinate = 2

// A sleeve ring lies level at the cuff and stands on edge at the chest. Its
// width then runs up the body, which does not grow with the build.
const levelStart = 0.35

// Cubic Hermite basis and its derivative for the shoulder centerline.
const endpointCubicWeight = 2
const endpointSquareWeight = 3
const tangentSquareWeight = 2
const endpointDerivativeWeight = 6
const tangentDerivativeWeight = 3
const entryTangentDerivativeWeight = 4
const exitTangentDerivativeWeight = 2

export function createSwimArm(meshes: MeshFactory, root: TransformNode, arm: TransformNode, side: number, color: string, forearm: Profile, fabric?: Profile | 'rolled', hand?: TransformNode) {
  // The inner rings stay inside the trunk. Successive rings turn with the arm,
  // keeping the shoulder and upper arm a continuous surface through the stroke.
  // The exposed forearm ends inside the roll. Both variants keep the
  // same elbow sections and the same wrist edge as the articulated palm.
  const rings = fabric === 'rolled' ? [crewArmClothing.underRoll] as const : fabric ?? swimShoulder.rings
  const cloth = fabric && fabric !== 'rolled'
  const name = cloth ? 'Set-in shirt sleeve' : fabric ? 'Shirted forearm' : 'Continuous swim shoulder and arm'
  const sides = cloth ? swimShoulder.sides : craft.palm.sides
  const neck = cloth ? swimShoulder.canvas : swimShoulder.entry
  const shoulder: Profile = rings.map(([y, x, z, halfWidth, halfDepth]) => [y, side * x, z, halfWidth, halfDepth])
  const profile: Profile = [...forearm, ...shoulder]
  const mesh = garment(meshes, root, name, color, profile, swimShoulder.softness, sides, !cloth)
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
  // The chest end belongs to the torso, so it moves outward with a broader build.
  const socket = new Vector3(startX - side * neck.sideShift, startY - neck.drop, startZ)
  const socketTangent = new Vector3(side * neck.tangent[0], neck.tangent[1], neck.tangent[2])
  const entry = socket.clone(), entryTangent = socketTangent.clone()
  const breadth = Vector3.One(), lastBreadth = Vector3.Zero()
  const fullness = profile.map(([y]) => armFullness(y))
  const travel = profile.map(([y]) => y >= startY ? 0 : Math.min(1, (startY - y) / (startY - endY)))
  const level = travel.map((t) => startY === endY ? 1 : smoothstep((t - levelStart) / (1 - levelStart)))
  const advance = new Vector3(NaN, NaN, NaN)
  let lastX = NaN, lastYaw = NaN, lastZ = NaN, lastBend = NaN
  const wrist = cloth ? undefined : wristNormals(side)
  const joint = crewArmClothing.elbow
  const bendBand = 0.081
  const diameter = 2
  const bendWeight = profile.map(([y]) => smoothstep((joint.y + bendBand - y) / (diameter * bendBand)))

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
    const wide = 1 + (breadth.x - 1) * fullness[ring] * level[ring], deep = 1 + (breadth.z - 1) * fullness[ring]
    for (let i = first; i < first + sides * coordinatesPerVertex; i += coordinatesPerVertex) {
      point.copyFrom(center)
      across.scaleAndAddToRef((rest[i] - x) * wide, point)
      depth.scaleAndAddToRef((rest[i + depthCoordinate] - z) * deep, point)
      point.toArray(positions, i)
    }
  }

  function fitPose() {
    const { x, y: yaw, z } = arm.rotation
    const bend = hand?.rotation.x ?? 0
    if (!mesh.isEnabled() || (arm.position.equals(advance) && shoulderBreadth(arm, breadth).equals(lastBreadth) && x === lastX && yaw === lastYaw && z === lastZ && bend === lastBend)) return
    advance.copyFrom(arm.position)
    shoulderBreadth(arm, breadth)
    lastBreadth.copyFrom(breadth)
    socket.multiplyToRef(breadth, entry)
    socketTangent.multiplyToRef(breadth, entryTangent)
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
      // Bend the sections through the joint while keeping the forearm
      // centreline locked to the elbow-to-grip axis. A simple blend of
      // transformed vertices collapses the elbow when the hand comes up.
      const [y, x0, z] = profile[ring]
      const wide = 1 + (breadth.x - 1) * fullness[ring] * level[ring], deep = 1 + (breadth.z - 1) * fullness[ring]
      const angle = bend * bendWeight[ring]
      const sin = Math.sin(angle), cos = Math.cos(angle)
      const flex = y < joint.y ? bend : 0
      const centerY = joint.y + (y - joint.y) * Math.cos(flex) - (z - joint.z) * Math.sin(flex)
      const centerZ = joint.z + (z - joint.z) * Math.cos(flex) + (y - joint.y) * Math.sin(flex)
      for (let i = ring * width; i < (ring + 1) * width; i += coordinatesPerVertex) {
        const radius = (rest[i + depthCoordinate] - z) * deep
        Vector3.TransformCoordinatesFromFloatsToRef(x0 + (rest[i] - x0) * wide, centerY - radius * sin, centerZ + radius * cos, matrix, point)
        point.addInPlace(advance).toArray(positions, i)
      }
    }
    for (let ring = forearm.length + 1; ring < profile.length; ring++) {
      fitBridge(ring * sides * coordinatesPerVertex, ring, travel[ring], x, yaw, z)
    }
    VertexData.ComputeNormals(positions, indices, normals)
    if (wrist) {
      Matrix.RotationYawPitchRollToRef(yaw, x, z, matrix)
      wrist(rest, normals, matrix, bend)
    }
    mesh.updateVerticesData(VertexBuffer.PositionKind, positions, true)
    mesh.updateVerticesData(VertexBuffer.NormalKind, normals)
  }
  return { mesh, fitPose }
}
