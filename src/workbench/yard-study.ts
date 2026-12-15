import { sails } from '../sailbloom'
import { yardCentre } from '../yard'
import { yard, yardStock } from '../assets/geometry/yard'
import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry } from './subject'

const beta = 1.17
const radius = 8.44
const angle = 1.18
const hour = 17.76
const focus = 0.63
const east = 6
const north = 7
const paints = Object.fromEntries(yard.colours.map((p, index) => [index, p.label]))
export const yardStudy: Entry = {
  ...landscapeStudy,
  id: 'cottage-garden',
  name: 'Our garden · Kit’s shelf',
  description: 'Arrange a piece behind Blue cottage. Try the same colours with the porch light on and the sun down.',
  group: 'Island',
  source: 'src/yard.ts',
  readout: 'Garden',
  cameraBeta: beta,
  cameraRadius: radius,
  angle,
  controls: [
    control('yardPiece', 'Furniture', 'cup', Object.fromEntries(yardStock.map((piece) => [piece.id, piece.name]))),
    control('fabric', 'Paint', '1', paints),
    control('sail', 'Barrel flower', '10', Object.fromEntries(sails.map((s) => [s.id, s.name]))),
    range('column', 'Across', east, 0, yard.columns, 1),
    range('row', 'Up the garden', north, 0, yard.rows, 1),
    control('face', 'Face', '2', Object.fromEntries(['North', 'East', 'South', 'West'].map((name, i) => [i, name]))),
    { key: 'laid', label: 'Set for visitors', value: true, type: 'checkbox' },
    { type: 'number', key: 'x', label: 'Focus X (m)', value: yardCentre.x, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: yardCentre.z, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: focus, ...sky.focusLimits },
    range('hour', 'Island hour', hour, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
}
