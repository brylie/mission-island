import type { Material } from '@babylonjs/core/Materials/material'
import { bindCoat } from './coat-mesh'
import { batchJoint } from './joint-batch'
import { garment } from '../assets/crew-shapes'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { animalModels, type AnimalId, type AnimalJoint, type AnimalModel, type AnimalShape } from './animal-catalog'
import type { MeshFactory } from '../island-meshes'
import { animalSides, sideKey, type AnimalPose } from './animal-pose'

// Builds a jointed animal from its model data and poses it from a sampled pose (docs/craft/animal-kit.md).

const lidTravel = 0.893
const fanStartIndex = 2
// Feather fans show both faces. The paint is shared by colour across the scene, so a fan takes its own
// two-sided copy rather than changing everyone's.
const twoSidedCopies = new WeakMap<Material, Material>()
function twoSided(material: Material) {
  let copy = twoSidedCopies.get(material)
  if (!copy) {
    copy = material.clone(material.name + ' two-sided') ?? material
    copy.backFaceCulling = false
    twoSidedCopies.set(material, copy)
  }
  return copy
}

function addShape(meshes: MeshFactory, model: AnimalModel, shape: AnimalShape, parent: TransformNode, side: number) {
  const color = model.paint[shape.paint]
  const [tiltX, tiltY, tiltZ] = shape.tilt ?? [0, 0, 0]
  if (shape.kind === 'loft') {
    const forward = shape.axis === 'z'
    const contour = shape.rings.map(([along, centre, width, depth]) => [along, 0, forward ? -centre : centre, width, depth] as const)
    const shell = garment(meshes, parent, model.name + ' contour', color, contour, 1, model.segments)
    const quarterTurn = Math.PI / (1 + 1)
    if (forward) shell.rotation.x = quarterTurn
    return
  }
  if (shape.kind === 'fan') {
    const material = twoSided(meshes.paint(color))
    const positions = shape.points.flatMap(([x, y, z]) => [side * x, y, z])
    // The mirrored copy winds the other way, so both wings face the light alike.
    const faces = shape.points.slice(fanStartIndex).flatMap((_, i) => side < 0 ? [0, i + 1, i + fanStartIndex] : [0, i + fanStartIndex, i + 1])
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
  return articulateAnimal(meshes, animalModels[id])
}

export function articulateAnimal(meshes: MeshFactory, model: AnimalModel) {
  const root = new TransformNode(model.name, meshes.scene)
  const nodes = new Map<string, TransformNode>()
  const rest = new Map<string, number>()

  function build(joint: AnimalJoint, side: number, key: string, parentKey: string | undefined) {
    const node = new TransformNode(model.name + ' ' + key, meshes.scene)
    const [x, y, z] = joint.pivot
    for (const shape of joint.shapes) {
      addShape(meshes, model, shape, node, side)
      if (shape.bothSides) addShape(meshes, model, shape, node, -side)
    }
    batchJoint(meshes, node)
    node.parent = (parentKey && nodes.get(parentKey)) || root
    node.position.set(side * x, y, z)
    nodes.set(key, node)
    rest.set(key, y)
  }
  // A joint under a mirrored joint hangs from the same side's copy of it.
  for (const [name, joint] of Object.entries(model.joints)) {
    const parent = joint.parent ? model.joints[joint.parent] : undefined
    if (!joint.mirrored) build(joint, 1, name, joint.parent)
    else for (const [side, sign] of animalSides) build(joint, sign, sideKey(name, side), parent?.mirrored ? sideKey(joint.parent ?? '', side) : joint.parent)
  }
  if (model.coat) bindCoat(meshes, model, model.coat, nodes, root)
  const eyes = nodes.get('eyes')
  const body = nodes.get('body') ?? root

  return {
    root,
    nodes,
    pose(sample: AnimalPose) {
      for (const [key, { x, y, z }] of Object.entries(sample.joints)) nodes.get(key)?.rotation.set(x, y, z)
      body.position.y = (rest.get('body') ?? 0) + sample.lift
      body.rotation.x += sample.pitch
      body.rotation.z += sample.roll
      if (eyes) eyes.scaling.y = 1 - lidTravel * (sample.lid ?? 0)
    },
  }
}
