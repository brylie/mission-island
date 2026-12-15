import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { accessibleShelf, weighShelf } from '../simulation/feeding-grounds'
import { surveyedSchools, driftwoodShallows } from '../simulation/driftwood-school'
import { shoalSurvey as s } from '../worlds/starter/layout/wildlife'
import { exportDraftJson } from './file-download'
import { nextShelf } from './shelf-preview'
import { landscapeStudy } from './landscape-study'
import { control, range, type Entry, type Values } from './subject'

const initial = surveyedSchools[0] ?? driftwoodShallows
const cameraRadius = 6.5
const beta = 0.64
const angle = -1.31
const duration = 90
const level = -0.15
const previewSeed = 914
const daylight = 10
const source = 'src/worlds/starter/layout/wildlife.ts'
const at = (v: Values) => ({ x: Number(v.x), z: Number(v.z) })
function save(v: Values) {
  const recipe = v.shelf === 'survey'
    ? { seed: v.surveySeed, density: v.abundance }
    : { ...at(v), roam: v.roam }
  exportDraftJson('juniper-shoals.json', {
    version: 1,
    source,
    project: 'Mission Island',
    sourceLicense: 'Apache-2.0',
    units: 'metres',
    axes: '+X east, +Z north',
    placement: v.shelf,
    recipe,
    preview: { ...at(v), seed: v.motionSeed, roam: v.roam, disturb: v.disturb },
  })
}

export const shelfStudy: Entry = {
  ...landscapeStudy,
  id: 'shelf-survey',
  group: 'Habitats',
  name: 'Travelling shoals',
  source: 'src/simulation/feeding-grounds.ts',
  description: 'Find shallow turning water below a creek, try a swimming visitor, then follow the school along the shelf. Release the camera to watch them leave the grid square.',
  readout: 'Coastal survey',
  duration,
  angle,
  cameraRadius,
  cameraBeta: beta,
  controls: [
    control('shelf', 'Placement', surveyedSchools.length ? 'survey' : 'anchor', { anchor: 'Place at centre', survey: 'Survey mouths' }),
    { type: 'number', key: 'x', label: 'Centre X (m)', value: initial.x, ...s.limits },
    { type: 'number', key: 'z', label: 'Centre Z (m)', value: initial.z, ...s.limits },
    { type: 'number', key: 'focusHeight', label: 'Camera height (m)', value: level, ...sky.focusLimits },
    { type: 'number', key: 'surveySeed', label: 'Survey seed', value: s.seed, min: 0, max: s.rollLimit, step: 1 },
    range('abundance', 'Wild site density', s.density, 0, 1, s.step),
    { type: 'number', key: 'motionSeed', label: 'Motion seed', value: previewSeed, min: 0, max: s.rollLimit, step: 1 },
    { type: 'checkbox', key: 'roam', label: 'Follow the shelf', value: true },
    { type: 'checkbox', key: 'followFish', label: 'Camera follows fish', value: true },
    { type: 'checkbox', key: 'disturb', label: 'Swimmer at 4 s', value: true },
    range('hour', 'Island hour', daylight, 0, sky.hour[2], sky.hour[3]),
    range('rain', 'Rain intensity', ...sky.rain),
  ],
  relatedOptions(changed, values) {
    if (changed === 'x' || changed === 'z') return { shelf: 'anchor' }
    if (changed === 'surveySeed' || changed === 'abundance') {
      const survey = { ...values, shelf: 'survey' }
      nextShelf(survey)
      return survey
    }
  },
  actions: [
    ...landscapeStudy.actions ?? [],
    { label: 'Next shelf', run: nextShelf, enabled: (v) => Number(v.abundance) > 0 },
    { label: 'Export shoal recipe', run: save, enabled: (v) => v.shelf === 'survey' || accessibleShelf(weighShelf(at(v))) },
  ],
}
