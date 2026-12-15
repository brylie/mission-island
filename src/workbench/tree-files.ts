import { drawTreeSheet } from '../assets/trees/tree-sheet'
import { atlas, leafTiles } from '../assets/geometry/boughs'
import { barkStudy } from '../assets/geometry/stem-plate'
import type { TreeTemplateOptions } from '../assets/trees/tree-catalog'
import { exportDraftJson } from './file-download'

const plates = { leaves: 'woodland-leaves.png', bark: 'woodland-bark.png' }

export function downloadTreeSheet(leaves: boolean) {
  const { canvas } = drawTreeSheet(leaves)
  const link = document.createElement('a')
  link.download = leaves ? plates.leaves : plates.bark
  link.href = canvas.toDataURL('image/png')
  link.click()
}

export function downloadTreeRecipe(recipe: TreeTemplateOptions) {
  const { size, metre } = barkStudy
  const source = 'src/assets/trees'
  exportDraftJson('woodland-' + recipe.species + '-' + recipe.seed + '.json', {
    version: 1,
    project: 'Mission Island',
    sourceLicense: 'Apache-2.0',
    units: 'metres',
    axes: 'left-handed, Y up, plant centred at ground level',
    source: source + '/tree-geometry.ts',
    generator: 'generateTreeGeometry',
    recipe,
    color: 'sRGB base maps multiplied by linear vertex RGB. Vertex alpha is bend weight.',
    uv: 'top row v=0',
    foliage: {
      sheet: plates.leaves,
      source: source + '/leaf-plate.ts',
      size: atlas.resolution * atlas.columns,
      tilePixels: atlas.resolution,
      firstTile: leafTiles,
      alphaCutoff: atlas.cut,
      doubleSided: true,
    },
    livingTreeWood: {
      sheet: plates.bark,
      source: source + '/stem-plate.ts',
      size,
      repeatVMetres: metre,
      wrapCircumferenceMetres: barkStudy.trunkCircumference,
      minimumWidthFraction: barkStudy.grainFloor,
    },
    otherWood: 'Deadwood and shrub stems use the bark recipe in src/assets/recipes/standard-surfaces.ts',
  })
}
