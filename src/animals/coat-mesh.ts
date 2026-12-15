import { Bone } from '@babylonjs/core/Bones/bone.js'
import { Skeleton } from '@babylonjs/core/Bones/skeleton.js'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import { Matrix } from '@babylonjs/core/Maths/math.vector.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { AnimalModel } from './animal-catalog'
import { coatSurface } from './coat-surface.ts'
import type { CoatRecipe } from './coat-recipe'

const channels = 4
const white = '#ffffff'
const cache = new WeakMap<CoatRecipe, ReturnType<typeof coatSurface>>()

export function bindCoat(m: MeshFactory, model: AnimalModel, coat: CoatRecipe, nodes: Map<string, TransformNode>, root: TransformNode) {
  const meshData = cache.get(coat) ?? coatSurface(model, coat, [...nodes.keys()])
  cache.set(coat, meshData)
  const { positions, triangles, colours, weights, bones } = meshData
  const mesh = m.surface(model.name + ' mantle', positions, triangles, white, root)
  const skin = new Skeleton(model.name, 'coat-' + root.uniqueId, m.scene)
  const joints = new Map<TransformNode, Bone>()
  for (const [key, node] of nodes) {
    const { x, y, z } = node.position
    const bone = new Bone(key, skin, joints.get(node.parent as TransformNode), Matrix.Translation(x, y, z))
    bone.linkTransformNode(node)
    joints.set(node, bone)
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colours, false, channels)
  mesh.setVerticesData(VertexBuffer.MatricesIndicesKind, bones, false, channels)
  mesh.setVerticesData(VertexBuffer.MatricesWeightsKind, weights, false, channels)
  mesh.skeleton = skin
  mesh.numBoneInfluencers = channels
  m.shadows.addShadowCaster(mesh, false)
  root.onDisposeObservable.addOnce(() => skin.dispose())
}
