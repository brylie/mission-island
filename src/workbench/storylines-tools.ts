import './storylines-tools.css'
import { readStorage, writeStorage } from '../browser-storage'
import { trustedThreshold } from '../residents/trust'
import { previewOffer, splitStoryFiles, storyDraft } from '../storylines/authoring'
import type { StoryDraft, StoryGraph, StoryOffer } from '../storylines/model'
import { fixedNeeds } from '../storylines/validation'
import { hoursPerDay } from '../weather'
import { storySavePath, workbenchSaveHeader } from '../workbench-save-contract'
import { element, label } from './storylines-dom'

const pendingKey = 'mission-island-storylines-save'
const success = 'Saved to src/worlds/starter/storylines/. Review the changed JSON files in Git.'
const httpSaved = 204
const noon = 12

export function configureSave(button: HTMLButtonElement, current: () => StoryDraft, notice: (message: string) => void) {
  if (!import.meta.env.DEV || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return
  const baseline = storyDraft()
  const original = JSON.stringify(splitStoryFiles(baseline))
  // Vite can restart before fetch resolves. Only acknowledge the save after
  // reload if the actual project matches what this tab submitted.
  const pending = readStorage('sessionStorage', pendingKey)
  if (pending) {
    writeStorage('sessionStorage', pendingKey, null)
    if (pending === original) notice(success)
  }
  button.hidden = false
  button.title = 'Write changed story files and restart the local dev server. Crews may need to rejoin.'
  button.onclick = async () => {
    const draft = current()
    const proposed = JSON.stringify(splitStoryFiles(draft))
    if (original === proposed) return notice('No changes to save.')
    button.disabled = true
    writeStorage('sessionStorage', pendingKey, proposed)
    notice('Saving to project… The local dev server will restart.')
    try {
      const response = await fetch(storySavePath, {
        method: 'POST',
        headers: { 'content-type': 'application/json', [workbenchSaveHeader]: 'save' },
        body: JSON.stringify({ baseline, draft }),
      })
      if (response.status !== httpSaved) {
        writeStorage('sessionStorage', pendingKey, null)
        notice('Save failed. ' + (await response.text() || 'Export your draft and check the dev server.'))
        button.disabled = false
        return
      }
      notice(success + ' Reload before editing again.')
    }
    catch {
      button.disabled = false
      notice('Could not confirm the save. Export your draft and check project files before retrying.')
    }
  }
}

function choice(row: HTMLElement, title: string, count: number, initial: number, suffix = '') {
  const part = element('label', title, 'story-field')
  const select = element('select')
  for (let i = 0; i < count; i++) select.add(new Option(i + suffix, String(i)))
  select.value = String(initial)
  part.append(select)
  row.append(part)
  return select
}

export function renderReplay(container: HTMLElement, offer: StoryOffer, graph: StoryGraph) {
  const row = element('div', '', 'story-row')
  const hour = choice(row, 'Island hour', hoursPerDay, noon, ':00')
  const trust = choice(row, 'Trust', trustedThreshold + 1, 0)
  container.replaceChildren(element('h3', 'Try a visit'), row)
  const all = [...new Set([...fixedNeeds(offer.id), ...offer.gates.all])]
  const minimum = offer.id === 'wren-swell' ? trustedThreshold : offer.gates.trust
  const gates = { ...offer.gates, all, trust: minimum }
  const prerequisites = new Set([...all, ...gates.any])
  if (prerequisites.size) container.append(element('p', 'Kept favors'))
  const title = (id: string) => graph.nodes.find((node) => node.id === id)?.title ?? label(id)
  const boxes = Array.from(prerequisites, (id) => {
    const field = element('label', title(id), 'visit-kept')
    const box = element('input')
    box.type = 'checkbox'
    box.value = id
    field.prepend(box)
    container.append(field)
    return box
  })
  const result = element('output')
  result.setAttribute('aria-live', 'polite')
  container.append(result, element('p', 'Tests visit filters on a normal day with a mended gate. Check the requirements above for world events. Active work and priority can change the outcome.', 'locked'))
  function update() {
    const kept = boxes.filter((box) => box.checked).map((box) => box.value)
    const sample = previewOffer({ ...offer, gates }, { hour: Number(hour.value), trust: Number(trust.value), kept }, title)
    result.dataset.pass = String(sample.eligible)
    result.textContent = label(sample.stop) + ' · ' + (sample.eligible ? 'Visit checks pass' : sample.reasons.join(' · '))
  }
  container.onchange = update
  update()
}
