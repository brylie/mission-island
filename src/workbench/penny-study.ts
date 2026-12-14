import { loft } from '../assets/geometry/boat-loft'
import { penny } from '../assets/geometry/penny-post'
import { lanternWater } from '../assets/geometry/lantern-site'
import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { groundHeight } from '../terrain'
import { landscapeStudy } from './landscape-study'
import { crossingDuration, letterHeight } from './penny-preview'
import { control, range, type Entry } from './subject'

const beta = 1.12
const angle = -0.57
const radius = 3.8
const afternoon = 15
const focus = lanternWater.level + letterHeight - groundHeight(penny.start)

export const letterStudy: Entry = {
  ...landscapeStudy,
  id: 'penny-post',
  group: 'Island',
  name: 'Penny Post',
  description: 'Follow Kit’s mailboat downstream. Compare repairs and banks in rain or sun. The launch is two seconds into the crossing.',
  source: 'src/penny-post.ts',
  readout: 'Passage',
  duration: crossingDuration,
  cameraBeta: beta,
  cameraRadius: radius,
  angle,
  controls: [
    control('penny', 'Boat', 'sail', { wreck: 'On the grate', wood: 'Wooden keel', sail: 'Mended sail' }),
    control('bank', 'Launch', 'east', { east: 'East', west: 'West' }),
    control('pennant', 'Keel boat flag', '0', Object.fromEntries(loft.flags.map((flag, i) => [String(i), flag.name]))),
    { type: 'checkbox', key: 'followLetter', label: 'Camera follows boat', value: true },
    { type: 'number', key: 'x', label: 'Focus X (m)', value: penny.start.x, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: penny.start.z, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: focus, ...sky.focusLimits },
    range('hour', 'Island hour', afternoon, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
}
