import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { drawChore, finishChore } from '../assets/farm-chores'
import { builds } from '../assets/farm-works'
import { choreLook } from '../assets/geometry/farm-chores'
import { farmWorks, jobFor, oddJobs, type FarmWork, type OddJob } from '../farm-week'
import { control, type Entry } from './subject'

const places = ['First', 'Second', 'Third']

export const farmJobStudy: Entry = {
  id: 'farm-jobs',
  name: 'Farm odd jobs',
  group: 'Farming',
  source: 'src/assets/farm-chores.ts',
  description: 'Compare each job spot before and after the work. The orange flag marks a spot that still needs doing.',
  controls: [
    control('job', 'Job', oddJobs[0].id, Object.fromEntries(oddJobs.map(({ id, name }) => [id, name])), true),
    control('stage', 'Stage', 'before', { before: 'To do', after: 'Done' }, true),
    control('spot', 'Spot', '0', Object.fromEntries(places.map((name, i) => [i, name])), true),
    control('coat', 'Paint', '0', { 0: 'Lagoon blue', 1: 'Marigold yellow' }, true),
  ],
  create(meshes, { job, stage, coat, spot }) {
    const id = job as OddJob
    const root = new TransformNode('Farm job', meshes.scene)
    const { paint } = choreLook
    const painting = jobFor(id).trade === 'paint'
    const finish = stage === 'after' ? paint.colours[Number(coat)] : paint.bare
    const place = Number(spot)
    // Swept leaves and pulled weeds leave nothing behind but the ground.
    const { size, y, hue } = choreLook.plot
    meshes.box(0, y, 0, ...size, hue, root)
    const state = painting ? finish : String(stage)
    drawChore(meshes, root, id, place, state)
    finishChore(meshes, root, id, place, state)
    if (stage !== 'before') return
    // A gate turns with its fence. Its flag and paint pot do not.
    const marks = new TransformNode('Job marker', meshes.scene)
    marks.parent = root
    if (id === 'gate') marks.rotation.y = -root.rotation.y
    drawChore(meshes, marks, id, place, 'flag')
    finishChore(meshes, marks, id, place, 'flag')
  },
}

export const farmWorkStudy: Entry = {
  id: 'farm-works',
  name: 'Farm improvements',
  group: 'Farming',
  source: 'src/assets/farm-works.ts',
  description: 'Inspect each lasting improvement the crew can buy at the yard slate.',
  controls: [control('work', 'Improvement', farmWorks[0].id, Object.fromEntries(farmWorks.map(({ id, name }) => [id, name])), true)],
  create(meshes, { work }) {
    const root = new TransformNode('Farm improvement', meshes.scene)
    builds[work as FarmWork].draw(meshes, root, 0)
  },
}
