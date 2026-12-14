import { boatStudy } from './boat-study'
import { gardenRoomModel } from '../assets/garden-room'
import { houseStock } from '../assets/geometry/green-life'
import { stormGrove } from '../assets/storm-grove'
import type { HouseItem } from '../green-life'
import { daySeconds } from '../weather'
import { control, range, type Entry } from './subject'

const cycleDays = 9
const tick = 0.1
const choices = (category: string) => Object.fromEntries(houseStock.filter((item) => item.category === category).map((item) => [item.id, item.label]))
const finish = (value: string | number | boolean): HouseItem => houseStock.find(({ id }) => id === value)!.id
export const greenStudies: Entry[] = [
  boatStudy,
  {
    id: 'garden-room',
    group: 'Site furnishings',
    name: 'Cottage garden room',
    description: 'Try the workshop stock and the two keepsakes. Both cottages use this assembly.',
    source: 'src/assets/garden-room.ts',
    controls: [
      control('wall', 'Panelling', 'spruce', choices('wall'), true),
      control('floor', 'Floor', 'chess', choices('floor'), true),
      { type: 'checkbox', key: 'piano', label: 'Upright piano', value: true, rebuild: true },
      { type: 'checkbox', key: 'seat', label: 'Upholstery', value: true, rebuild: true },
      { type: 'checkbox', key: 'silver', label: 'Silver study', value: true, rebuild: true },
      { type: 'checkbox', key: 'boat', label: 'Homecoming', value: true, rebuild: true },
    ],
    angle: Math.PI / (1 + 1),
    create(meshes, values) {
      const owned: HouseItem[] = []
      if (values.seat) owned.push('seat')
      if (values.piano) owned.push('piano')
      gardenRoomModel(meshes, { wall: finish(values.wall), floor: finish(values.floor), owned }, Boolean(values.silver), Boolean(values.boat))
    },
  },
  {
    id: 'storm-grove',
    group: 'Site furnishings',
    name: 'Fallen wood at the ford',
    description: 'Compare the same tree after a storm. A new bough falls at the cloudburst and the old trunk stays.',
    source: 'src/assets/storm-grove.ts',
    controls: [
      range('days', 'Island days', 0, 0, cycleDays, tick),
      { type: 'checkbox', key: 'salvage', label: 'Taken on day one', value: false },
    ],
    create(meshes) {
      const view = stormGrove(meshes)
      return (_, values) => view.update(true, Number(values.days) * daySeconds, values.salvage ? 0 : undefined)
    },
  },
]
