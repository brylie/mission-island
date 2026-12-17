import type { EpisodeWindow, Visit } from '../storylines/episode'
import { hoursPerDay } from '../weather'
import { element } from './storylines-dom'
import { field } from './storylines-editor'

interface Preview {
  stages: string[]
  initial: string
  elapsed: string
  conflict: string
  sample: (stage: string, visit: Visit) => { title: string, reason: string, line: string }
}

export function episodePreview(scene: Pick<EpisodeWindow, 'from' | 'dawns'>, options: Preview) {
  const panel = element('section')
  panel.id = 'story-replay'
  const stage = field('Crew progress', options.initial, options.stages)
  const row = element('div', '', 'story-row')
  const dawns = field(options.elapsed, scene.dawns)
  const hour = field('Island hour', scene.from)
  for (const { input } of [dawns, hour]) input.setAttribute('min', '0')
  hour.input.setAttribute('max', String(hoursPerDay - 1))
  row.append(dawns.part, hour.part)
  const conflict = element('label', options.conflict, 'visit-kept')
  const box = element('input')
  box.type = 'checkbox'
  conflict.prepend(box)
  const result = element('output')
  result.setAttribute('aria-live', 'polite')
  panel.append(element('h3', 'Try an episode'), stage.part, row, conflict, result)
  function update() {
    if (!dawns.input.checkValidity() || !hour.input.checkValidity()) {
      result.dataset.pass = 'false'
      result.textContent = 'Use whole dawns from zero and an hour from 0 to 23.'
      return
    }
    const { title, reason, line } = options.sample(stage.input.value, {
      dawns: Number(dawns.input.value),
      hour: Number(hour.input.value),
      busy: box.checked,
    })
    result.dataset.pass = String(!reason)
    result.textContent = [title, reason, line].filter(Boolean).join(' · ')
  }
  panel.oninput = update
  update()
  return panel
}
