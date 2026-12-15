import { onHighwood } from '../worlds/starter/highwood-habitat-source'
import { landscapeStudy } from './landscape-study'
import type { Entry } from './subject'
import { exportWood, hasWild, visitWild, woodlandControls, woodlandRelated } from './woodland-study'

const cameraRadius = 15
const cameraBeta = 1.41
const angle = -0.67
const duration = 90
const portraitBeta = 1.698
const trunkAngle = 0.79
const boughAngle = -0.78
const trunkRadius = 1.245
const boughRadius = 1.624
const pine = { beta: portraitBeta, alpha: trunkAngle, radius: trunkRadius }
const rowan = { beta: portraitBeta, alpha: boughAngle, radius: boughRadius }
const site = { beta: cameraBeta, alpha: angle, radius: cameraRadius }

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
  tracking: { key: 'watchBird', view: (v) => v.watchBird === 'clearing' ? site : v.watchBird === 'jay' ? rowan : pine },
  relatedOptions: woodlandRelated,
  actions: [
    ...landscapeStudy.actions ?? [],
    { label: 'Next wild site', run: visitWild, enabled: hasWild },
    { label: 'Export site recipe', run: exportWood, enabled: (v) => v.policy === 'natural' || onHighwood({ x: Number(v.x), z: Number(v.z) }) },
  ],
}
