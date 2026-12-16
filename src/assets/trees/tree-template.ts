import { canopyMaterial, trunkMaterial } from './crown-light'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../../island-meshes'
import { generateTreeGeometry, templateBudget, type SwayHooks, type TreeGeometry } from './tree-geometry'
import { treeSpecies, type TreeCollision, type TreeTemplateOptions } from './tree-catalog'
import type { MeshData } from './tree-mesh'

const colorStride = 4

type TreePart = 'trunk' | 'crown'
type TreeRecipe = 'bark' | 'needles' | 'broadleaf'

// Local sway weights live on the vertices. Metadata identifies each moving part.
interface TreePartTag { treePart: TreePart, species: TreeTemplateOptions['species'], sway: SwayHooks }

export interface TreeTemplate {
  root: TransformNode
  // One merged mesh per material, ready to clone for thin instances.
  trunk?: Mesh
  crown?: Mesh
  parts: Mesh[]
  collision: TreeCollision
  // Furthest horizontal reach from the origin, for spacing placements.
  crownRadius: number
  triangles: number
  // The [lowest, highest] triangle count this species and tier should land in.
  budget: readonly [number, number]
  // Which budget table the template answers to, so mixed rows can say which limit applies.
  budgetClass: TreeGeometry['budget']
  sway: SwayHooks
}

// Wood and cut foliage stay separate, including at the far tier.
function upload(meshes: MeshFactory, name: string, data: MeshData, recipe: TreeRecipe, root: TransformNode, tag: TreePartTag) {
  // Faceted geometry carries one normal per face, so the factory skips its smoothing pass.
  const living = treeSpecies[tag.species].habit === 'tree'
  const material = tag.treePart === 'crown'
    ? canopyMaterial(meshes.scene)
    : living ? trunkMaterial(meshes.scene) : meshes.paintRecipe(recipe)
  const mesh = meshes.surface(name, data.positions, data.indices, material, root, data.uvs, data.normals)
  mesh.setVerticesData(VertexBuffer.ColorKind, data.colors, false, colorStride)
  mesh.metadata = tag
  return mesh
}

// Bakes one species × age × exposure × seed into a template whose origin sits at the
// trunk base. Exposed forms lean toward +x: rotate each instance so +x points downwind.
export function buildTreeTemplate(meshes: MeshFactory, options: TreeTemplateOptions, root?: TransformNode, attach?: (anchors: NonNullable<TreeGeometry['anchors']>) => void): TreeTemplate {
  const name = `${options.species} ${options.age} ${options.exposure} ${options.seed} ${options.tier}`
  const parent = root ?? new TransformNode(name, meshes.scene)
  const geometry = generateTreeGeometry(options)
  if (geometry.anchors) attach?.(geometry.anchors)
  const tag = (treePart: TreePart): TreePartTag => ({ treePart, species: options.species, sway: geometry.sway })
  const trunk = geometry.bark.indices.length ? upload(meshes, `${name} trunk`, geometry.bark, 'bark', parent, tag('trunk')) : undefined
  const crown = geometry.foliage.indices.length ? upload(meshes, `${name} crown`, geometry.foliage, geometry.foliageRecipe, parent, tag('crown')) : undefined
  return {
    root: parent,
    trunk,
    crown,
    parts: [trunk, crown].filter((part): part is Mesh => Boolean(part)),
    collision: geometry.collision,
    crownRadius: geometry.crownRadius,
    triangles: geometry.triangles,
    budget: templateBudget(geometry, options.tier),
    budgetClass: geometry.budget,
    sway: geometry.sway,
  }
}
