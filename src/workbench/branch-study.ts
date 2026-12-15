import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { birdModel } from '../assets/branch-bird'
import { smoothstep } from '../math/smoothstep'
import type { TreeBird } from '../simulation/tree-birds'
import { control, type Entry } from './subject'

const beta = 1.414
const angle = -0.343
const radius = 0.598
const half = 0.5
const headroom = 0.025
const grip = 0.07
const bough = 0.021
const length = 0.61
const rings = 20
const duration = 4
const depart = 1.33
const span = 0.29
const lift = 0.45
const width = 0.82
const repeat = 1.5
const height = 0.14
const down = -0.59
const brown = '#7a6457'

export const branchStudy: Entry = {
  id: 'bark-and-bough',
  name: 'Bark and bough',
  group: 'Animals',
  source: 'src/assets/forest-visitors.ts',
  description: 'Watch from the side for the toes, bill and tail. Scrub a departure to see the last contact and the first wingbeat.',
  readout: 'Tree birds',
  duration,
  angle,
  cameraBeta: beta,
  cameraRadius: radius,
  cameraFocus: [0, headroom, 0],
  ground: { height: down, color: '#91a08a' },
  controls: [
    control('bird', 'Bird', 'jay', { jay: 'Eurasian jay', woodpecker: 'Great spotted woodpecker' }, true),
    control('moment', 'Moment', 'watching', { watching: 'Watching', busy: 'Calling or probing', sheltering: 'Sheltering', departure: 'Leave the tree', flying: 'In flight' }),
    { key: 'footing', label: 'Show support', type: 'checkbox', value: true },
  ],
  create(m, options, _reportError, observe) {
    const species = options.bird as TreeBird
    const climbs = species === 'woodpecker'
    const stage = new TransformNode('Bird framing', m.scene)
    const bird = birdModel(m, species)
    bird.root.parent = stage
    const r = climbs ? grip : bough
    const support = m.cylinder(0, climbs ? 0 : -r, climbs ? r : 0, r + r, r + r, length, rings, brown, stage)
    if (!climbs) support.rotation.z = Math.PI * half
    stage.position.y = climbs ? 0 : -height * half
    bird.pose('watching', 0, 1)
    return ({ time }, values) => {
      const t = Math.max(0, time - depart)
      const flying = values.moment === 'flying'
      const driving = values.moment === 'departure'
      const fraction = flying ? 1 : driving ? smoothstep(Math.min(1, t / span)) : 0
      const atRest = values.moment === 'sheltering' ? 'sheltering' : 'watching'
      const busy = climbs ? 'probing' : 'calling'
      const action = flying || (driving && t > 0) ? 'flying' : values.moment === 'busy' ? busy : atRest
      support.setEnabled(Boolean(values.footing) && !flying)
      support.position.y = (climbs ? 0 : -r) - (driving ? t * lift : 0)
      support.position.z = (climbs ? r : 0) - (driving ? t * width * (climbs ? -1 : 1) : 0)
      bird.pose(action, time, 1, 0, { spread: fraction, phrase: time % repeat })
      observe(action)
    }
  },
}
