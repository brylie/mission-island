import { starterBuildingReview } from '../assets/recipes/workbench-building-vehicle-studies'
import { createHouse } from '../assets/buildings'
import { buildings } from '../world'
import { starterResidents } from '../worlds/starter/residents'
import { control, range, type Entry } from './subject'

export const houseStudy: Entry = {
  id: 'house',
  name: 'Island houses',
  group: 'Starter buildings',
  source: 'src/assets/buildings.ts',
  angle: starterBuildingReview.angle,
  fieldSite: (values) => {
    const index = Number(values.variant)
    return { name: 'Juniper Island', offset: { ...buildings[index], y: 0 }, heading: buildings[index].heading, replaceBuilding: index }
  },
  description: 'Inspect the exterior, windows, roofline, and foundation of each building.',
  controls: [
    control('variant', 'Building', '0', Object.fromEntries(starterBuildingReview.names.entries()), true),
    control('drawing', 'Last reply', 'none', { none: 'Ordinary day', weather: 'School · rain book', garden: 'School · seeds', tea: 'Clinic · late shift' }),
    range('hour', 'Clock hour', ...starterBuildingReview.clock),
    range('bell', 'School bell · seconds since the pull', ...starterBuildingReview.bell),
    { type: 'checkbox', key: 'lit', label: 'Light the windows', value: false },
    { type: 'checkbox', key: 'repaint', label: 'Try a new finish', value: false, rebuild: true },
    { type: 'color', key: 'plaster', label: 'Plaster', value: '#f5da99', rebuild: true },
    { type: 'color', key: 'tiles', label: 'Roof', value: '#486754', rebuild: true },
  ],
  create(meshes, values) {
    const building = buildings[Number(values.variant)]
    const household = starterResidents.find(({ schedule }) => schedule.household.building === building)?.schedule.household
    const paint = values.repaint ? { wall: String(values.plaster), roof: String(values.tiles) } : {}
    // Face the bench camera. The field anchor restores this lot’s orientation.
    const model = createHouse(meshes, { ...building, ...paint, x: 0, z: 0, heading: 0 }, household)
    return (_, current) => {
      const picture = current.drawing
      model.drawing?.(picture === 'weather' || picture === 'garden' || picture === 'tea' ? picture : undefined)
      model.clock?.(Number(current.hour))
      model.bell?.(Number(current.bell))
      model.showWindows(Boolean(current.lit))
    }
  },
}
