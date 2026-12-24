import { meadow } from '../assets/geometry/pasture'
import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry } from './subject'
import { pastureDuration } from './pasture-preview'

const half = 0.5
const beta = 0.69
const radius = 16.8
const portraitBeta = 1.216
const portraitRadius = 4.1
const fromSide = -0.07
const wide = { beta, radius, alpha: Math.PI * half }
const close = { beta: portraitBeta, radius: portraitRadius, alpha: fromSide }
const hour = 9
const focus = 0.45

export const pastureStudy: Entry = {
  ...landscapeStudy,
  id: 'pasture',
  group: 'Island',
  name: 'Two bells meadow',
  description: 'Watch Pip follow the ewes. Change a bell at ten seconds, then scrub forward to see the old side grow back. Heavy rain gives them a break.',
  source: 'src/simulation/pasture.ts',
  readout: 'Grazing',
  duration: pastureDuration,
  cameraBeta: wide.beta,
  cameraRadius: wide.radius,
  angle: wide.alpha,
  tracking: { key: 'grazer', view: (values) => values.grazer === 'view' ? wide : close },
  controls: [
    control('pastureBell', 'Call after ten seconds', 'none', { none: 'Neither', rowan: 'Rowan', farm: 'Farm plots' }),
    control('grazer', 'Follow', 'view', { view: 'Field', Mallow: 'Mallow', Pepper: 'Pepper', Pip: 'Pip' }),
    { type: 'number', key: 'x', label: 'Focus X (m)', value: meadow.x + meadow.width * half, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: meadow.z + meadow.depth * half, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: focus, ...sky.focusLimits },
    range('hour', 'Island hour', hour, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
}
