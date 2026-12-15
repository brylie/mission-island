import { groundLayer } from '../assets/geometry/ground-layer'
import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry } from './subject'

const beta = 1.32
const radius = 3.64
const hour = 15
const focus = 0.46
const angle = 0.61
const step = 0.01, halfTurn = 3.14
const length = 6
const limit = 99999
const vergeX = -469.05, vergeZ = 253.76

export const underfootStudy: Entry = {
  ...landscapeStudy,
  id: 'underfoot',
  group: 'Island',
  name: 'Underfoot',
  description: 'Follow two pairs of boots through the mill meadow. Scrub the walk to see the stems part and spring back. Move the focus to any open ground or change the scatter seed.',
  source: 'src/assets/floor-community.ts',
  readout: 'Ground layer',
  duration: length,
  cameraBeta: beta,
  cameraRadius: radius,
  angle,
  controls: [
    control('underfoot', 'Walkers', 'pair', { still: 'Wind only', solo: 'One walker', pair: 'Two walkers' }),
    control('grassQuality', 'Ground detail', 'full', { full: 'High', low: 'Low', off: 'Off' }),
    range('course', 'Bearing (rad)', 0, -halfTurn, halfTurn, step),
    { type: 'number', key: 'scatter', label: 'Grass seed', value: groundLayer.seed, min: 1, max: limit, step: 1 },
    { type: 'number', key: 'x', label: 'Focus X (m)', value: vergeX, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: vergeZ, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: focus, ...sky.focusLimits },
    range('hour', 'Island hour', hour, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
}
