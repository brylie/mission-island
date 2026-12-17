import { westPrint } from '../storylines/west-print'
import { windowHours } from '../storylines/episode'
import type { StoryDraft } from '../storylines/model'
import { westLineLabels, westSteps, westTrackStep, type WestTrackFacts, type WestTrackScene } from '../storylines/west-track'
import { episodePreview } from './storylines-episode'
import { button, element } from './storylines-dom'
import { field, openForm } from './storylines-editor'

const progress: Record<string, Partial<WestTrackFacts>> = {
  'Uncleared bend': { roadClear: false, invited: false, markers: 0 },
  'Road cleared': { invited: false, markers: 0 },
  'Bundle collected': { markers: 0 },
  'First strip tied': { markers: 1 },
  'Both strips tied': {},
  'Helping Jo': { phase: 'help' },
  'Walking together': { phase: 'guiding' },
  'Signaling from a sail': { phase: 'guiding', signaling: true },
  'Patrol brought Jo in': { phase: 'patrol' },
  'Crew brought Jo in': { phase: 'done' },
  'Starting practice': { phase: 'practice' },
}

function preview(scene: WestTrackScene, id: string) {
  const both = 2
  const samplePrint = id === 'west-track:thanks'
  const panel = episodePreview(scene, {
    stages: Object.keys(progress),
    initial: samplePrint ? 'Crew brought Jo in' : id === 'west-track:signal' ? 'Signaling from a sail' : 'Both strips tied',
    elapsed: 'Dawns since marking',
    conflict: 'Starter shift or active fire',
    sample(stage, visit) {
      const { step, reason, line } = westTrackStep({
        roadClear: true,
        invited: true,
        markers: both,
        phase: 'idle',
        ...visit,
        ...progress[stage],
      }, scene)
      return { title: westLineLabels[step], reason, line }
    },
  })
  if (samplePrint) {
    const image = element('img')
    Object.assign(image, westPrint({ print: both, strips: [1, 0] }))
    image.className = 'story-print'
    panel.prepend(element('small', 'Sample print · Two walkers at Westfell'), image)
  }
  return panel
}

function edit(draft: StoryDraft, apply: (draft: StoryDraft) => void) {
  const scene = draft.scenes['west-track']
  const form = element('form', '', 'scene-form')
  const row = element('div', '', 'story-row')
  const dawns = field('Dawns after marking', scene.dawns)
  const from = field('From hour', scene.from)
  const until = field('Until hour', scene.until)
  row.append(dawns.part, from.part, until.part)
  const walks = field('Daylight walks after', scene.walks, ['either', 'patrol'])
  form.append(
    element('h2', 'West track after dark'),
    row,
    walks.part,
    element('p', 'Wait 1 to 30 dawns. Use whole hours from 18 to 24. Choose either outcome or patrol only for practice. Accepted walks have no time limit.', 'fixed-rules'),
    element('h3', 'Trail notes and dialogue'),
    element('p', 'Up to 160 characters per line. Leave off quotes.'),
  )
  const lines = westSteps.map((step) => {
    const { part, input } = field(westLineLabels[step], scene[step], undefined, true)
    form.append(part)
    return { step, input }
  })
  openForm(form, () => {
    const edited = { ...scene, dawns: Number(dawns.input.value), from: Number(from.input.value), until: Number(until.input.value), walks: walks.input.value as WestTrackScene['walks'] }
    for (const { step, input } of lines) edited[step] = input.value
    return { ...draft, scenes: { ...draft.scenes, 'west-track': edited } }
  }, apply)
}

export function westAction(draft: StoryDraft, id: string, apply: (draft: StoryDraft) => void) {
  const scene = draft.scenes['west-track']
  return {
    button: button('Edit scene', () => edit(draft, apply), 'gold'),
    note: 'West track after dark · ' + windowHours(scene) + '\nDaylight walks after ' + (scene.walks === 'either' ? 'either outcome' : 'patrol only'),
    preview: preview(scene, id),
  }
}
