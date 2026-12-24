import { createFarm } from '../island-farm'
import { farmPlots, type PlotStage } from '../farm'
import { vegetables, type Vegetable } from '../farmstead'
import { control, type Entry } from './subject'

export const farmStudy: Entry = {
  id: 'farm',
  name: 'Kitchen garden',
  group: 'Farming',
  source: 'src/assets/farm-produce.ts',
  fieldSite: () => ({ name: 'Island Farm', offset: { x: 0, y: 0, z: 0 }, replaceFarm: true }),
  description: 'Compare the pea trellis, winter squash vines and carrot rows through each stage of growth.',
  controls: [
    control('plot', 'Growth stage', 'ripe', { grass: 'Grass', tilled: 'Tilled', planted: 'Planted', watered: 'Watered', ripe: 'Ripe' }),
    control('crop', 'Crop', 'mixed', { mixed: 'Mixed planting', carrot: 'Carrots', peas: 'Peas', squash: 'Squash' }),
    control('dressing', 'Soil', 'plain', { plain: 'Plain', compost: 'Compost' }),
  ],
  create(meshes, values) {
    const show = createFarm(meshes)
    let prior = ''
    const draw = (settings: typeof values) => {
      const key = [settings.plot, settings.crop, settings.dressing].join()
      if (key === prior) return
      prior = key
      const beds = farmPlots.map((_, i) => ({
        crop: settings.crop === 'mixed' ? vegetables[i % vegetables.length] : settings.crop as Vegetable,
        dressed: settings.plot !== 'grass' && settings.dressing === 'compost',
      }))
      show(farmPlots.map(() => settings.plot as PlotStage), beds)
    }
    draw(values)
    return (_, settings) => draw(settings)
  },
}
