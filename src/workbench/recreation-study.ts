import { grounds } from '../assets/geometry/recreation'
import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import type { Ground } from '../recreation'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry } from './subject'

const cameraRadius = 9
const cameraBeta = 1.22
const angle = -1.24
const duration = 7.5
const head = 1.25
const power = 54
const limit = 100
const span = 30

export const recreationStudy: Entry = {
  ...landscapeStudy,
  id: 'summer-courts',
  group: 'Physics',
  name: 'Summer courts',
  source: 'src/simulation/playground.ts',
  description: 'Try a throw from the starting line. Set the power and direction, then watch a bounce in slow motion or listen from the other end.',
  readout: 'Free play',
  duration,
  angle,
  cameraRadius,
  cameraBeta,
  controls: [
    control('pitch', 'Place', 'hoops', Object.fromEntries(Object.entries(grounds).map(([id, site]) => [id, site.title]))),
    range('effort', 'Throw power (%)', power, 0, limit, 1),
    range('direction', 'Aim offset (°)', 0, -span, span, 1),
    { type: 'number', key: 'x', label: 'Focus X (m)', value: grounds.hoops.x, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: grounds.hoops.z, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus height (m)', value: head, ...sky.focusLimits },
    range('hour', 'Island hour', ...sky.hour),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
  relatedOptions(changed, values) {
    if (changed !== 'pitch') return
    const { x, z } = grounds[values.pitch as Ground]
    return { x, z }
  },
}
