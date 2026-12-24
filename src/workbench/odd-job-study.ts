import { oddPropModels, oddPropStage as stage } from '../assets/geometry/odd-jobs'
import { oddProp, type OddProp } from '../assets/odd-job-props'
import { control, type Entry } from './subject'

const kinds = Object.keys(oddPropModels) as OddProp[]
const all = 'all'
const half = 0.5

export const oddJobStudy: Entry = {
  id: 'odd-job-props',
  name: 'Odd jobs · things to find',
  group: 'Site furnishings',
  source: 'src/assets/geometry/odd-jobs.ts',
  description: 'Everything an odd job or callout can set down. Compare the whole set at one scale, or turn one thing around.',
  controls: [control('prop', 'Show', all, { [all]: 'The whole set', ...Object.fromEntries(kinds.map((kind) => [kind, kind])) }, true)],
  create(meshes, values) {
    const shown = values.prop === all ? kinds : kinds.filter((kind) => kind === values.prop)
    const columns = Math.min(stage.columns, shown.length)
    const rows = Math.ceil(shown.length / columns)
    shown.forEach((kind, index) => {
      const { root } = oddProp(meshes, kind)
      root.position.set((index % columns - (columns - 1) * half) * stage.spacing, 0, ((rows - 1) * half - Math.floor(index / columns)) * stage.spacing)
      root.setEnabled(true)
    })
  },
}
