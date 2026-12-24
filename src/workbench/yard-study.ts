import { sails } from '../sailbloom'
import { patios, plotCentre } from '../garden-sites'
import { crewHomes } from '../world'
import { patioShelf, yardCentre } from '../yard'
import { patioPreview } from '../assets/recipes/yard-preview'
import { patio, yard, yardStock } from '../assets/geometry/yard'
import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry } from './subject'

const beta = 1.17
const radius = 8.44
const angle = 0.41
const hour = 17.76
const focus = 0.63
const east = 6
const north = 7
const paints = Object.fromEntries(yard.colours.map((p, index) => [index, p.label]))
const headings = Object.fromEntries(['North', 'East', 'South', 'West'].map((name, i) => [i, name]))
const visitors = { key: 'laid', label: 'Set for visitors', value: true, type: 'checkbox' } as const

function viewControls(centre: { x: number, z: number }, time: number): NonNullable<Entry['controls']> {
  return [
    { type: 'number', key: 'x', label: 'Focus X (m)', value: centre.x, ...sky.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: centre.z, ...sky.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: focus, ...sky.focusLimits },
    range('hour', 'Island hour', time, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ]
}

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
    control('face', 'Face', '2', headings),
    visitors,
    ...viewControls(yardCentre, hour),
  ],
}

// Look along the side path. A view from directly behind Amber lands
// inside the eaves of the boat loft.
const patioAngle = 1.06
const patioRadius = 6.47
const patioBeta = 0.99
const patioHour = 16.3
const focusDecimals = 2
const half = 0.5

function patioCentre(home: number) {
  const { x, z } = plotCentre(patios[home])
  return { x: Number(x.toFixed(focusDecimals)), z: Number(z.toFixed(focusDecimals)) }
}

export const patioStudy: Entry = {
  ...yardStudy,
  id: 'cottage-patio',
  name: 'Cottage patios · A place of your own',
  description: 'Try either cottage’s furniture, keep the middle path open and compare the worn and freshly painted door motifs.',
  cameraBeta: patioBeta,
  cameraRadius: patioRadius,
  angle: patioAngle,
  readout: 'Patio',
  controls: [
    control('cottage', 'Home', '0', Object.fromEntries(crewHomes.map((home, index) => [index, home.name]))),
    control('yardPiece', 'Furniture', 'blue', Object.fromEntries(patioShelf.map((piece) => [piece.id, piece.name]))),
    control('fabric', 'Paint', '0', paints),
    range('column', 'Across', 1, 0, patio.columns, half),
    range('row', 'From boards', 1, 0, patio.rows, half),
    control('face', 'Face', '0', headings),
    visitors,
    { key: 'painted', label: 'Fresh paint', value: true, type: 'checkbox' },
    ...viewControls(patioCentre(0), patioHour),
  ],
  relatedOptions(changed, values) {
    if (changed === 'cottage') return patioCentre(Number(values.cottage))
    if (changed !== 'yardPiece') return
    const item = patioShelf.find((piece) => piece.id === values.yardPiece)
    const at = patioPreview.pieces.find((piece) => piece.id === item?.id)?.at
    if (at && item) return { column: at.col + item.span[0] * half, row: at.row + item.span[1] * half, fabric: String(at.colour) }
  },
}
