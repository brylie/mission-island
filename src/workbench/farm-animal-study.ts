import { stockPaths } from '../worlds/starter/layout/sites'
import { createFarmAnimal, farmAnimals, type Animal } from '../assets/farm-animals'
import { control, type Entry } from './subject'

const orbitScale = 1.71
const studyLength = 12
const angle = 0.83

export const farmAnimalStudies: Entry[] = (Object.keys(farmAnimals) as Animal[]).map((id) => {
  const model = farmAnimals[id]
  const coat = id === 'clover' ? 'dairy-cow' : id === 'bramble' ? 'dairy-goat' : 'laying-hens'
  return {
    id: 'farm-' + id,
    name: model.name + ' · ' + (id === 'clover' ? 'Dairy cow' : id === 'bramble' ? 'Dairy goat' : 'Laying hen'),
    group: 'Farming',
    source: 'src/assets/geometry/' + coat + '.ts',
    description: model.size + '. Compare walking, grazing and care at the shelter.',
    duration: studyLength,
    angle,
    cameraRadius: model.lengthM * orbitScale,
    controls: [control('mood', 'Activity', 'quiet', { quiet: 'Looking around', walking: 'Walking', pasture: 'Foraging', eating: 'Feeding at the rail', resting: 'Resting' })],
    create(m) {
      const animal = createFarmAnimal(m, id)
      const path = stockPaths.routes[Object.keys(farmAnimals).indexOf(id)]
      return ({ time }, { mood }) => animal.pose(time, mood === 'eating' || mood === 'pasture', mood === 'resting', false, undefined, time * path.walk / path.pace, mood === 'walking', mood === 'pasture')
    },
  }
})
