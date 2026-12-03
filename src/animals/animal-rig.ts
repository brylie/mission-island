import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { animalModels, type AnimalId, type AnimalJoint, type AnimalModel, type AnimalShape } from '../assets/geometry/highwood-animals'
import type { MeshFactory } from '../island-meshes'
import { animalSides, sideKey, type AnimalPose } from './animal-pose'

// Builds a jointed animal from its model data and poses it from a sampled pose (docs/craft/animal-kit.md).

const fanStartIndex = 2

function addShape(meshes: MeshFactory, model: AnimalModel, shape: AnimalShape, parent: TransformNode, side: number) {
  const color = model.paint[shape.paint]
  const [tiltX, tiltY, tiltZ] = shape.tilt ?? [0, 0, 0]
  if (shape.kind === 'fan') {
    const material = meshes.paint(color)
    material.backFaceCulling = false
    const positions = shape.points.flatMap(([x, y, z]) => [side * x, y, z])
    const faces = shape.points.slice(fanStartIndex).flatMap((_, i) => [0, i + 1, i + fanStartIndex])
    const mesh = meshes.surface(model.name + ' feathers', positions, faces, material, parent)
    meshes.shadows.addShadowCaster(mesh, false)
    return
  }
  const [x, y, z] = shape.at
  const mesh = shape.kind === 'ellipsoid'
    ? meshes.sphere(side * x, y, z, ...shape.size, color, parent, true, model.segments)
    : meshes.cylinder(side * x, y, z, shape.top, shape.bottom, shape.height, shape.sides, color, parent)
  mesh.rotation.set(tiltX, side * tiltY, side * tiltZ)
}

export function createAnimal(meshes: MeshFactory, id: AnimalId) {
  const model: AnimalModel = animalModels[id]
  const root = new TransformNode(model.name, meshes.scene)
  const nodes = new Map<string, TransformNode>()
  const rest = new Map<string, number>()

  function build(joint: AnimalJoint, side: number, key: string, parentKey: string | undefined) {
    const node = new TransformNode(model.name + ' ' + key, meshes.scene)
    node.parent = (parentKey && nodes.get(parentKey)) || root
    const [x, y, z] = joint.pivot
    node.position.set(side * x, y, z)
    for (const shape of joint.shapes) {
      addShape(meshes, model, shape, node, side)
      if (shape.bothSides) addShape(meshes, model, shape, node, -side)
    }
    nodes.set(key, node)
    rest.set(key, y)
  }
  // A joint under a mirrored joint hangs from the same side's copy of it.
  for (const [name, joint] of Object.entries(model.joints)) {
    const parent = joint.parent ? model.joints[joint.parent] : undefined
    if (!joint.mirrored) build(joint, 1, name, joint.parent)
    else for (const [side, sign] of animalSides) build(joint, sign, sideKey(name, side), parent?.mirrored ? sideKey(joint.parent ?? '', side) : joint.parent)
  }
  const body = nodes.get('body') ?? root

  return {
    root,
    nodes,
    pose(sample: AnimalPose) {
      for (const [key, { x, y, z }] of Object.entries(sample.joints)) nodes.get(key)?.rotation.set(x, y, z)
      body.position.y = (rest.get('body') ?? 0) + sample.lift
      body.rotation.x += sample.pitch
      body.rotation.z += sample.roll
    },
  }
}
