import { juniperNatureReview } from '../assets/recipes/workbench-wildlife-studies'
import { createGroundCover } from '../biome-scenery'
import { juniperCenter } from '../juniper-habitat'
import { groundHeight } from '../terrain'
import type { Entry } from './subject'

const { clearingOffset, maxGrowthSeed, scalePercent } = juniperNatureReview
const clearing = { x: juniperCenter.x + clearingOffset.x, z: juniperCenter.z + clearingOffset.z }
const fieldSite = () => ({ name: 'Juniper Hollow', offset: { ...clearing, y: groundHeight(clearing) } })

export const natureEntries: Entry[] = [
  ...(['clover', 'tussock'] as const).map((id): Entry => ({
    id,
    name: id === 'clover' ? 'Clover patch' : 'Grass tussock',
    group: 'Plants',
    fieldSite,
    source: 'src/biome-scenery.ts',
    description: 'Compare leaf arrangement and growth at the scale of a single patch.',
    controls: [
      { type: 'number', key: 'seed', label: 'Growth seed', value: 0, min: 0, max: maxGrowthSeed, step: 1, rebuild: true },
      { type: 'range', key: 'growth', label: 'Mature size (%)', ...scalePercent },
    ],
    create(meshes, settings) {
      const { mesh: patch } = createGroundCover(meshes, id === 'tussock', Number(settings.seed))
      return (_, values) => patch.scaling.setAll(Number(values.growth) / scalePercent.value)
    },
  })),
]
