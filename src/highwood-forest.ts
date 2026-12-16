import type { Material } from '@babylonjs/core/Materials/material'
import { type Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FloatArray } from '@babylonjs/core/types'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import '@babylonjs/core/Meshes/thinInstanceMesh'
import { highwoodForestLook as look } from './assets/recipes/highwood-forest'
import type { TreeTemplateOptions, TreeTier } from './assets/trees/tree-catalog'
import { fieldStands } from './assets/field-stands'
import { treeMaterialVariant } from './assets/trees/crown-light'
import { buildTreeTemplate, type TreeTemplate } from './assets/trees/tree-template'
import type { MeshFactory } from './island-meshes'
import { besideCamp } from './curiosity-sites'
import { westShrub } from './west-track'
import { plantMatrix, plantNormalMatrix } from './plant-matrix'
import { shearedNormalsMaterial } from './sheared-normals'
import { bankSprays } from './bank-sprays'
import { coastalCanopy } from './green-planting'
import { standingPlants } from './highwood-standing'
import type { Point } from './world'
import { plantTemplateOptions, type Planting } from './worlds/starter/highwood-planting'

// Draws Highwood's forest so it costs little however many plants it holds:
// - far trees are merged into one static mesh per tile and material, so a tile
//   is a few draw calls and off-screen tiles are culled whole;
// - near tiles show detailed templates as thin instances, one draw per template,
//   rebuilt only when the set of near tiles changes;
// - understory draws only close by, where fog and the ground take over beyond.
// Nothing here adds physics bodies; walking solids come from the shared planting.

const matrixStride = 16
const colorStride = 4
const vec3Stride = 3
const uvStride = 2
const half = 0.5
const halfTile = 0.5

interface Tile { key: string, centre: Point, canopy: Planting[], understory: Planting[], far: Mesh[], near: boolean, close: boolean }

const comboKey = (plant: Planting, tier: TreeTier) => `${plant.species} ${plant.age} ${plant.exposure} ${plant.variant} ${tier}`
const tileKey = (x: number, z: number) => `${Math.floor(x / look.tileM)},${Math.floor(z / look.tileM)}`

const normal = new Vector3()

// Normals carried by a normal matrix and made unit length again, into `out`.
function transformNormals(normals: Float32Array, matrix: Matrix, out: FloatArray) {
  for (let i = 0; i < normals.length; i += vec3Stride) {
    Vector3.TransformNormalFromFloatsToRef(normals[i], normals[i + 1], normals[i + vec3Stride - 1], matrix, normal)
    normal.normalize()
    out[i] = normal.x
    out[i + 1] = normal.y
    out[i + vec3Stride - 1] = normal.z
  }
}

interface FarGroup { parts: VertexData[], vertices: number, indices: number }

// Bakes the far templates of a tile's trees into one mesh per material. Two passes
// size typed arrays exactly, at half the memory of plain number arrays.
function mergeFar(meshes: MeshFactory, tile: Tile, template: (plant: Planting) => TreeTemplate, farMaterial: (material: Material) => Material) {
  const groups = new Map<Material, FarGroup>()
  for (const plant of tile.canopy) {
    const matrix = plantMatrix(plant), normalMatrix = plantNormalMatrix(plant)
    for (const part of template(plant).parts) {
      const material = farMaterial(part.material!)
      const group = groups.get(material) ?? { parts: [], vertices: 0, indices: 0 }
      groups.set(material, group)
      // Copy, or transforming the data would move the shared template too.
      const data = VertexData.ExtractFromMesh(part, true, true)
      const normals = data.normals ? Float32Array.from(data.normals) : undefined
      data.transform(matrix)
      // A sheared shrub's normals follow the inverse transpose, which `transform` doesn't use.
      if (normals && data.normals) transformNormals(normals, normalMatrix, data.normals)
      group.parts.push(data)
      group.vertices += data.positions!.length / vec3Stride
      group.indices += data.indices!.length
    }
  }
  return [...groups].map(([material, group]) => {
    const merged = new VertexData()
    merged.positions = new Float32Array(group.vertices * vec3Stride)
    merged.normals = new Float32Array(group.vertices * vec3Stride)
    merged.uvs = new Float32Array(group.vertices * uvStride)
    merged.colors = new Float32Array(group.vertices * colorStride).fill(1)
    merged.indices = new Uint32Array(group.indices)
    let vertex = 0, index = 0
    for (const data of group.parts) {
      merged.positions.set(data.positions!, vertex * vec3Stride)
      merged.normals.set(data.normals!, vertex * vec3Stride)
      if (data.uvs) merged.uvs.set(data.uvs, vertex * uvStride)
      if (data.colors) merged.colors.set(data.colors, vertex * colorStride)
      for (let i = 0; i < data.indices!.length; i++) merged.indices[index + i] = data.indices![i] + vertex
      vertex += data.positions!.length / vec3Stride
      index += data.indices!.length
    }
    const mesh = new Mesh(`Highwood far ${tile.key}`, meshes.scene)
    merged.applyToMesh(mesh)
    mesh.material = material
    mesh.isPickable = false
    mesh.receiveShadows = true
    // The typed arrays stay with the geometry, so Babylon can rebuild the GPU buffers after a lost WebGL context.
    mesh.freezeWorldMatrix()
    return mesh
  })
}

export function createHighwoodForest(meshes: MeshFactory) {
  // Detail ranges; the graphics setting pulls them in on older computers.
  const ranges = { nearM: look.nearM, understoryM: look.understoryM }
  const templates = new Map<string, TreeTemplate>()
  // Far silhouettes draw with their own copies of the tree materials: a material shared
  // with the near thin instances lost the far crowns entirely once both drew.
  const farMaterials = new Map<Material, Material>()
  const farMaterial = (material: Material) => {
    let copy = farMaterials.get(material)
    if (!copy) {
      copy = treeMaterialVariant(material, 'far')
      farMaterials.set(material, copy)
    }
    return copy
  }
  // Near batches draw with copies that light sheared shrubs by their inverse transpose.
  const nearMaterials = new Map<Material, Material>()
  const nearMaterial = (material: Material) => {
    let copy = nearMaterials.get(material)
    if (!copy) {
      copy = shearedNormalsMaterial(treeMaterialVariant(material, 'sheared'))
      nearMaterials.set(material, copy)
    }
    return copy
  }
  function template(plant: Planting, tier: TreeTier = 'far') {
    const key = comboKey(plant, tier)
    let found = templates.get(key)
    if (!found) {
      found = buildTreeTemplate(meshes, plantTemplateOptions(plant, tier) as TreeTemplateOptions)
      found.root.setEnabled(false)
      templates.set(key, found)
    }
    return found
  }

  const tiles = new Map<string, Tile>()
  // The plants standing with the island's roads: the bake's, or with a previewed draft road
  // cleared the same way the bake clears (src/highwood-standing.ts).
  for (const plant of [...standingPlants(), ...coastalCanopy(), ...fieldStands(), ...bankSprays()]) {
    const key = tileKey(plant.x, plant.z)
    let tile = tiles.get(key)
    if (!tile) {
      const [i, j] = key.split(',').map(Number)
      tile = { key, centre: { x: (i + half) * look.tileM, z: (j + half) * look.tileM }, canopy: [], understory: [], far: [], near: false, close: false }
      tiles.set(key, tile)
    }
    // Keep shrubby willows below a walker's face where the old trail
    // passes through a thicket. The canopy and perch anchors stay put.
    if (plant.layer === 'understory') tile.understory.push(besideCamp(westShrub(plant)))
    else tile.canopy.push(plant)
  }
  // Exposed crest trees stand on skylines, where a switch between tiers would show; they
  // always draw detailed. There are few of them.
  const alwaysNear = (plant: Planting) => plant.exposure === 'exposed'
  for (const tile of tiles.values()) tile.far = mergeFar(meshes, { ...tile, canopy: tile.canopy.filter((plant) => !alwaysNear(plant)) }, (plant) => template(plant), farMaterial)

  // One thin-instance mesh per detailed template, shared by every near tile.
  const crowns = new Map<string, Mesh[]>()
  const shrubs = new Map<string, Mesh[]>()
  function batchFor(plant: Planting, batches: Map<string, Mesh[]>) {
    const key = comboKey(plant, 'near')
    let parts = batches.get(key)
    if (!parts) {
      parts = template(plant, 'near').parts.map((part) => {
        const batch = part.clone(`Highwood ${key}`, null, true)
        batch.makeGeometryUnique()
        // The template's root stays disabled; a clone must leave it, or it is hidden too.
        batch.parent = null
        batch.setEnabled(false)
        batch.receiveShadows = true
        // Sheared shrubs aren't a uniform scale. Babylon's thin-instance shader ignores the
        // non-uniform scaling flag, so their copy of the material relights them (src/sheared-normals.ts).
        if (batch.material) batch.material = nearMaterial(batch.material)
        // The batch stays at the origin; its instances place the plants.
        batch.freezeWorldMatrix()
        // Low shrubs and bracken cast little shade; leaving them out of the shadow map saves a pass of triangles.
        if (plant.layer !== 'understory') meshes.shadows.addShadowCaster(batch, false)
        return batch
      })
      batches.set(key, parts)
    }
    return parts
  }

  // A 64 m tile touching the camera can also contain ferns 90 m away.
  // Keep the large batches, but upload only the plants within one
  // refresh of their range. Leave the farther canopy buffers untouched.
  let centre: Point | undefined
  function rebuild(batches: Map<string, Mesh[]>, eye?: Point) {
    const matrices = new Map<string, number[]>()
    const radius = ranges.understoryM + look.understoryBandM
    for (const tile of tiles.values()) {
      if (eye && !tile.close) continue
      for (const plant of eye ? tile.understory : tile.canopy) {
        if (eye) {
          const x = plant.x - eye.x, z = plant.z - eye.z
          if (x * x + z * z >= radius * radius) continue
        }
        else if (!tile.near && !alwaysNear(plant)) continue
        const key = comboKey(plant, 'near')
        batchFor(plant, batches)
        const list = matrices.get(key) ?? []
        plantMatrix(plant).copyToArray(list, list.length)
        matrices.set(key, list)
      }
    }
    for (const [key, parts] of batches) {
      const list = matrices.get(key)
      for (const part of parts) {
        part.setEnabled(Boolean(list?.length))
        if (!list?.length) continue
        // Setting the matrices also refreshes the batch's bounds to cover every instance.
        part.thinInstanceSetBuffer('matrix', new Float32Array(list), matrixStride, true)
      }
    }
  }

  // Crest trees draw from the start, before any tile turns near.
  rebuild(crowns)

  return {
    // Switch tiles between tiers as the camera moves; rebuilds only when a tile changes.
    update(camera: Point, close: boolean) {
      let changed = false
      let replant = !centre || Math.hypot(camera.x - centre.x, camera.z - centre.z) >= look.understoryBandM
      for (const tile of tiles.values()) {
        // Distance to the nearest point of the tile, so a corner near the camera counts as near.
        const half = look.tileM * halfTile
        const range = Math.hypot(Math.max(0, Math.abs(camera.x - tile.centre.x) - half), Math.max(0, Math.abs(camera.z - tile.centre.z) - half))
        const near = close && range < (tile.near ? ranges.nearM + look.bandM : ranges.nearM)
        const understory = close && range < (tile.close ? ranges.understoryM + look.understoryBandM : ranges.understoryM)
        if (understory !== tile.close) {
          tile.close = understory
          replant = true
        }
        if (near !== tile.near) {
          tile.near = near
          changed = true
          for (const mesh of tile.far) mesh.setEnabled(!near)
        }
      }
      if (changed) rebuild(crowns)
      if (replant) {
        centre = { x: camera.x, z: camera.z }
        rebuild(shrubs, centre)
      }
    },
    setDetail(nearM: number, understoryM: number) {
      if (ranges.understoryM !== understoryM) centre = undefined
      Object.assign(ranges, { nearM, understoryM })
    },
    stats() {
      let near = 0
      for (const tile of tiles.values()) if (tile.near) near++
      return { tiles: tiles.size, near, templates: templates.size, batches: crowns.size + shrubs.size }
    },
  }
}
