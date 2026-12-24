import { laneTrees } from './farm-solids.ts'
import { barkStudy } from './assets/geometry/stem-plate.ts'
import { greenTrees, gardens } from './assets/geometry/seabrook-gardens.ts'
import { northernTreeGeometry } from './assets/geometry/starter-scenery.ts'
import type { TreeTemplateOptions, TreeSpecies } from './assets/trees/tree-catalog.ts'
import { treeCollision } from './assets/trees/tree-collision.ts'
import { islandTrees, northernProps } from './scenery.ts'
import { plantTemplateOptions, type Planting } from './worlds/starter/highwood-planting.ts'

const palette = ['rowan', 'scots-pine', 'birch', 'scots-pine'] as const
const heightScale = northernTreeGeometry.silhouette.height

export function vergeTree(x: number, z: number, height: number, index: number, species: TreeSpecies = palette[index % palette.length]): Planting {
  const { young, old, cycle } = barkStudy.verge
  const age = height < young ? 'young' : height > old && index % cycle === 0 ? 'old' : 'mature'
  const plant: Planting = { x, z, species, variant: index % gardens.variants, age, exposure: 'sheltered', layer: 'canopy', heading: index * gardens.branchAngle, scale: 1 }
  const trunk = treeCollision(plantTemplateOptions(plant, 'near') as TreeTemplateOptions)
  if (trunk.shape === 'upright') plant.scale = height / trunk.height
  return plant
}

// Keep the old gameplay positions and collision envelopes. The Highwood renderer
// can batch town and forest trees together, including the distant crowns.
export function coastalCanopy() {
  const oldTrees = islandTrees().map(({ x, z, height, variant }) => vergeTree(x, z, height, variant))
  const ridge = northernProps().filter(({ tree }) => tree).map(({ x, z, size, index }) => vergeTree(x, z, size * heightScale, index))
  const avenue = greenTrees.map(([x, z, height, species], index) => vergeTree(x, z, height, index, species))
  return [...oldTrees, ...ridge, ...avenue, ...laneTrees]
}
