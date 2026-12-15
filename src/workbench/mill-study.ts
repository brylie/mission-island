import { mossBank } from '../assets/geometry/moss-bank'
import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry } from './subject'
import { springDuration } from './mill-preview'
import { wide, close } from '../assets/recipes/mill-views'

const hour = 11
const focus = 0.13
const { joint } = mossBank.runs[0]
const { foot } = mossBank.runs[1]
const half = 0.5
export const millStudy: Entry = {
  ...landscapeStudy,
  id: 'mill-rill',
  group: 'Island',
  name: 'Spring above the mill',
  description: 'Leave the rill spilling or join the gutters at two seconds. Watch the wet bank and follow the visitor. Change both gates at 46 and 48 seconds to wet the other side.',
  source: 'src/simulation/mill-flight.ts',
  readout: 'Spring',
  duration: springDuration,
  cameraBeta: wide.beta,
  cameraRadius: wide.radius,
  angle: wide.alpha,
  tracking: { key: 'watchBird', view: (v) => v.watchBird === 'view' ? wide : close },
  controls: [
    control('rillPath', 'Water to', 'Pine', { spill: 'Spill', Pine: 'Pine bank', Mill: 'Mill bank' }),
    { type: 'checkbox', key: 'switchBank', label: 'Swap banks later', value: false },
    control('watchBird', 'Follow', 'view', { 'view': 'Gutters', 'crested-tit': 'Crested tit' }),
    { type: 'number', key: 'x', label: 'Focus X (m)', value: (joint.x + foot.x) * half, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: (joint.z + foot.z) * half, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: focus, ...sky.focusLimits },
    range('hour', 'Island hour', hour, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
}
