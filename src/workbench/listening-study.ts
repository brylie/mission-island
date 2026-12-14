import { onHighwood } from '../worlds/starter/highwood-habitat-source'
import { landscapeStudy } from './landscape-study'
import type { Entry } from './subject'
import { exportWood, hasWild, visitWild, woodlandControls, woodlandRelated } from './woodland-study'

const cameraRadius = 15
const cameraBeta = 1.41
const angle = -0.67
const duration = 90

export const listeningStudy: Entry = {
  ...landscapeStudy,
  id: 'listening-places',
  group: 'Habitats',
  name: 'Woodland listening places',
  source: 'src/simulation/forest-life.ts',
  description: 'Plant a listening place among existing trees or survey likely woodland. Scrub a visit, walk through or wait for the owls.',
  readout: 'Habitat survey',
  duration,
  angle,
  cameraRadius,
  cameraBeta,
  controls: woodlandControls,
  relatedOptions: woodlandRelated,
  actions: [
    ...landscapeStudy.actions ?? [],
    { label: 'Next wild site', run: visitWild, enabled: hasWild },
    { label: 'Export site recipe', run: exportWood, enabled: (v) => v.policy === 'natural' || onHighwood({ x: Number(v.x), z: Number(v.z) }) },
  ],
}
