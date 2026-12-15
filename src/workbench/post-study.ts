import { postSeats } from '../post-perches'
import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry } from './subject'
import { shop, mantle, shoulder } from '../assets/recipes/stationers-views'

const hour = 9
const length = 165
const { rail } = postSeats

export const postStudy: Entry = {
  ...landscapeStudy,
  id: 'post-visit',
  group: 'Island',
  name: 'A reader at the desk',
  description: 'Listen outside Hall. Compare a busy step, a familiar visitor and a first day. Follow either bird to see what the other changes.',
  source: 'src/simulation/post-life.ts',
  readout: 'Street',
  duration: length,
  cameraBeta: shop.beta,
  cameraRadius: shop.radius,
  angle: shop.alpha,
  tracking: { key: 'watchBird', view: (v) => v.watchBird === 'view' ? shop : v.watchBird === 'gull' ? mantle : shoulder },
  controls: [
    control('postCover', 'Street', 'empty', { empty: 'Gone fishing', quiet: 'Looking across', busy: 'At the counter' }),
    { type: 'checkbox', key: 'familiar', label: 'Familiar jay', value: true },
    control('watchBird', 'Follow', 'view', { view: 'Returns desk', jay: 'Inky', gull: 'Gull' }),
    { type: 'number', key: 'x', label: 'Focus X (m)', value: rail.x, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: rail.z, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: rail.y, ...sky.focusLimits },
    range('hour', 'Island hour', hour, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
}
