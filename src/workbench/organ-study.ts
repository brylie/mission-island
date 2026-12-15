import { goldfinch } from '../assets/geometry/goldfinch'
import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry } from './subject'
import { organDuration } from './organ-preview'

const beta = 1.27
const radius = 4.55
const hour = 15
const focus = 0.87
const angle = 1.03
const swing = 0.73
const step = 0.01
export const organStudy: Entry = {
  ...landscapeStudy,
  id: 'goldfinch',
  group: 'Island',
  name: 'Two Left Boots',
  description: 'Listen for an answer after one second. Compare pulls from four seconds, or turn the handles together at the market. The angle is measured to the right of the track.',
  source: 'src/goldfinch.ts',
  readout: 'Goldfinch',
  duration: organDuration,
  cameraBeta: beta,
  cameraRadius: radius,
  angle,
  controls: [
    control('musicBox', 'Wheeled organ', 'pair', { waiting: 'In the mud', solo: 'One rope', pair: 'Pull together', market: 'Market day' }),
    range('pullAcross', 'Pull angle (rad)', 0, -swing, swing, step),
    { type: 'checkbox', key: 'followOrgan', label: 'Follow Goldfinch', value: true },
    { type: 'checkbox', key: 'pulley', label: 'Double the ropes', value: false },
    { type: 'checkbox', key: 'performers', label: 'Market · show players', value: true },
    { type: 'checkbox', key: 'harmony', label: 'Market · add high part', value: true },
    { type: 'number', key: 'x', label: 'Focus X (m)', value: goldfinch.hollow.x, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: goldfinch.hollow.z, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: focus, ...sky.focusLimits },
    range('hour', 'Island hour', hour, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
}
