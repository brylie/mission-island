import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { patches } from './assets/contact-shade'
import { createFlatbed, poseFlatbed } from './assets/flatbed'
import { compactTractorSpec } from './assets/geometry/compact-tractor'
import { cabTrim } from './assets/geometry/road-cab'
import { createLearnerFleetView } from './learner-fleet-view'
import { moveTo } from './island-render-pose'
import { truckSnapDistance } from './island-render-settings'
import type { MeshFactory } from './island-meshes'
import type { Player, Snapshot } from './protocol'
import { routeContactHeight } from './route-contact'
import { flatbedGroundDrive } from './vehicles/flatbed'
import type { GroundDrive } from './vehicles/ground-drive'
import { responsePickupDrive, compactTractorDrive } from './vehicles/learner-drives'
import { distance, offset, type Point } from './world'

const stride = 3
const zIndex = 2
const { shade } = cabTrim
const sides = [-1, 1]

function tyreShade(meshes: MeshFactory, contact: ShaderMaterial, root: TransformNode, { halfTrack, axles }: GroundDrive['wheels'], frontTrack = halfTrack) {
  const shape = patches()
  const [aft, fore] = axles
  shape.add(0, 0, (aft + fore) * shade.half, halfTrack * shade.belly, (fore - aft) * shade.run, shade.body, shade.sections)
  for (const sign of sides) {
    shape.add(sign * halfTrack, 0, aft, shade.width, shade.length, shade.tyre)
    shape.add(sign * frontTrack, 0, fore, shade.width, shade.length, shade.tyre)
  }
  const mesh = shape.draw(meshes, contact, 'Road contact')
  const template = mesh.getVerticesData(VertexBuffer.PositionKind)!
  const vertices = new Float32Array(template)
  mesh.setVerticesData(VertexBuffer.PositionKind, vertices, true)
  let last: { x: number, z: number, heading: number } | undefined
  return (camera: Point) => {
    const at = root.position
    const heading = root.rotation.y
    mesh.setEnabled(root.isEnabled() && distance(at, camera) < shade.range)
    if (!mesh.isEnabled() || (last && distance(at, last) < shade.step && Math.abs(heading - last.heading) < shade.turn)) return
    last = { x: at.x, z: at.z, heading }
    for (let i = 0; i < vertices.length; i += stride) {
      const p = offset(last, template[i], template[i + zIndex])
      vertices[i] = p.x
      vertices[i + 1] = routeContactHeight(p) + shade.lift
      vertices[i + zIndex] = p.z
    }
    mesh.updateVerticesData(VertexBuffer.PositionKind, vertices, true)
  }
}

export function roadFleet(meshes: MeshFactory, contact: ShaderMaterial) {
  const flatbed = createFlatbed(meshes)
  const truck = flatbed.root
  truck.setEnabled(false)
  let wheelRotation = 0
  const learnerFleet = createLearnerFleetView(meshes)
  const pickup = learnerFleet.node('pickup'), tractor = learnerFleet.node('tractor')
  const motors = { flatbed: truck.position, tractor: tractor.position, pickup: pickup.position }
  const tyres = [
    tyreShade(meshes, contact, truck, flatbedGroundDrive.wheels),
    tyreShade(meshes, contact, pickup, responsePickupDrive.wheels),
    tyreShade(meshes, contact, tractor, compactTractorDrive.wheels, compactTractorSpec.frontTire.halfTrack),
  ]
  const truckStep = { x: 0, z: 0 }
  return {
    flatbed,
    truck,
    learnerFleet,
    motors,
    truckStep,
    shade(camera: Point) {
      for (const draw of tyres) draw(camera)
    },
    update(state: Snapshot, factor: number, delta: number, viewer?: Player) {
      const pose = state.truck
      const snap = !truck.isEnabled() || Math.hypot(truck.position.x - pose.x, truck.position.z - pose.z) > truckSnapDistance
      const blend = snap ? 1 : factor
      const { x, z } = truck.position
      moveTo(truck, pose, pose.y, factor)
      Object.assign(truckStep, { x: truck.position.x - x, z: truck.position.z - z })
      truck.rotation.x += (pose.pitch - truck.rotation.x) * blend
      truck.rotation.z += (pose.roll - truck.rotation.z) * blend
      if (!snap) wheelRotation += pose.speed * delta / flatbedGroundDrive.wheels.radius
      poseFlatbed(flatbed, wheelRotation, pose.steering, pose.suspension, blend)
      learnerFleet.update(state, viewer, factor, delta)
    },
  }
}
