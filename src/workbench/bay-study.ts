import { bay } from '../assets/geometry/bay-bells'
import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { quarterTurnRadians } from '../math/angles'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry } from './subject'
import { tuneArrangements } from './bay-preview'

const beta = 1.49
const radius = 32
const afternoon = 18.9
const focus = 5.3
const duration = 41
export const bayStudy: Entry = {
  ...landscapeStudy,
  id: 'three-bells',
  group: 'Island',
  name: 'Three bells home',
  description: 'Scrub a welcome for Kestrel. Change the order, add an answer from the ramp and listen to the tune from either side.',
  source: 'src/bay-bells.ts',
  readout: 'Welcome',
  duration,
  cameraBeta: beta,
  cameraRadius: radius,
  angle: quarterTurnRadians,
  controls: [
    control('refrain', 'Bell order', '012', tuneArrangements),
    { type: 'checkbox', key: 'calling', label: 'Someone at the ramp', value: true },
    { type: 'checkbox', key: 'followKestrel', label: 'Follow Kestrel', value: true },
    { type: 'number', key: 'x', label: 'Focus X (m)', value: bay.stations[1].boardX, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: bay.deckZ - radius, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: focus, ...sky.focusLimits },
    range('hour', 'Island hour', afternoon, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
}
