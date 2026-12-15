import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { fireSite } from '../wildfire'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry } from './subject'

const hour = 11
const beta = 1.26
const radius = 4.1
const focus = 0.62
const glade = fireSite('pinewoods-glade')
const lastDawn = 7

export const returnStudy: Entry = {
  ...landscapeStudy,
  id: 'returning-light',
  group: 'Island',
  name: 'Returning light',
  description: 'Move between the six clearings. Compare the same ground before and after a fire, then revisit the centre after a smaller one.',
  source: 'src/fire-ground.ts',
  readout: 'Returning light',
  cameraBeta: beta,
  cameraRadius: radius,
  controls: [
    control('revisit', 'Clearing', 'wide', { quiet: 'Before', spot: 'One patch', wide: 'All five', again: 'Middle burns again on day four' }),
    range('dawns', 'Dawns since first fire', 1, 0, lastDawn, 1),
    control('refuge', 'Brush shelter', 'none', { none: 'Leave it', gold: 'Gold cups', rose: 'Rose bells' }),
    { type: 'number', key: 'x', label: 'Focus X (m)', value: glade.x, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: glade.z, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: focus, ...sky.focusLimits },
    range('hour', 'Island hour', hour, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
}
