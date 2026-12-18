import { pairedPrint } from '../west-walk'
import { westPrint } from '../storylines/west-print'
import { windowHours } from '../storylines/episode'
import type { StoryDraft } from '../storylines/model'
import { daylightWalk, type WestTrackStep, westLineLabels, westSteps, westTrackStep, type WestTrackFacts, type WestTrackScene } from '../storylines/west-track'
import { episodePreview } from './storylines-episode'
import { button, element } from './storylines-dom'
import { field, openForm } from './storylines-editor'

const progress = {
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
} satisfies Record<string, Partial<WestTrackFacts>>

const initial: Record<Exclude<WestTrackStep, 'busy'>, keyof typeof progress> = {
  road: 'Uncleared bend',
  lead: 'Road cleared',
  first: 'Bundle collected',
  second: 'First strip tied',
  wait: 'Both strips tied',
  call: 'Both strips tied',
  meet: 'Helping Jo',
  guide: 'Walking together',
  signal: 'Signaling from a sail',
  patrol: 'Patrol brought Jo in',
  thanks: 'Crew brought Jo in',
  practice: 'Patrol brought Jo in',
}

function joSpeaks(step: WestTrackStep) {
  return ['call', 'meet', 'guide', 'signal', 'patrol', 'practice', 'thanks'].includes(step)
}

function printSample() {
  const sample = element('section', '', 'story-sample')
  const image = element('img', '', 'story-print')
  const controls = element('details')
  const walkers = field('Walkers', 'two', ['one', 'two'])
  const placements = ['before', 'after']
  const pine = field('Pine Elbow', 'after', placements)
  const rock = field('Rock Turn', 'before', placements)
  controls.append(element('summary', 'Vary the print · Preview only'), walkers.part, pine.part, rock.part)
  sample.append(element('small', 'Sample print · Westfell'), image, controls)
  function draw() {
    const print = walkers.input.value === 'two' ? pairedPrint : 1
    const strips = [pine, rock].map(({ input }) => placements.indexOf(input.value))
    Object.assign(image, westPrint({ print, strips }))
  }
  controls.oninput = draw
  draw()
  return sample
}

function preview(scene: WestTrackScene, selected: keyof typeof initial) {
  const both = 2
  const defaults = {
    dawns: selected === 'wait' ? 0 : scene.dawns,
    from: selected === 'practice' ? daylightWalk.from : scene.from,
  }
  const panel = episodePreview(defaults, {
    stages: Object.keys(progress),
    initial: initial[selected],
    elapsed: 'Dawns since marking',
    conflict: 'Starter shift or active fire',
    sample(stage, visit) {
      const { step, reason, line } = westTrackStep({
        roadClear: true,
        invited: true,
        markers: both,
        phase: 'idle',
        ...visit,
        ...progress[stage as keyof typeof progress],
      }, scene)
      const title = step === 'busy' ? '' : westLineLabels[step]
      return { title, reason, line }
    },
  })
  if (selected !== 'thanks') return panel
  const preview = element('div')
  preview.append(printSample(), panel)
  return preview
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
    const { part, input } = field((joSpeaks(step) ? 'Jo · ' : '') + westLineLabels[step], scene[step], undefined, true)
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
  const selected = id.slice('west-track:'.length) as keyof typeof initial
  const speaker = joSpeaks(selected) ? 'Visitor · Jo\n' : ''
  return {
    button: button('Edit scene', () => edit(draft, apply), 'gold'),
    note: speaker + 'West track after dark · ' + windowHours(scene) + '\nDaylight walks after ' + (scene.walks === 'either' ? 'either outcome' : 'patrol only'),
    preview: preview(scene, selected),
  }
}
