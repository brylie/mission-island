import { fold } from '../assets/geometry/sky-fold'
import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry } from './subject'

const hour = 18.75
const angle = -0.035
const eye = 1.49
const radius = 8.6
const step = 0.02

export const foldStudy: Entry = {
  ...landscapeStudy,
  id: 'west-fold',
  name: 'Westfell · the night sail',
  group: 'Island',
  description: 'Move a rocker towards its brass stud to line up the two shadows. Compare the old light with the next morning.',
  source: 'src/sky-fold.ts',
  angle,
  cameraBeta: eye,
  cameraRadius: radius,
  controls: [
    control('crossing', 'Print', 'loose', { loose: 'Loose', together: 'Crossing', dawn: 'Next morning' }),
    range('hull', 'Amber rocker', fold.start[0], -1, 1, step),
    range('mast', 'Green rocker', fold.start[1], -1, 1, step),
    { type: 'number', key: 'x', label: 'Focus X (m)', value: fold.x, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: fold.z, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: fold.screen.y, ...sky.focusLimits },
    range('hour', 'Island hour', hour, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
}
