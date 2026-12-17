import { newStoryOffer, storyDraft, validateStoryDraft } from '../storylines/authoring'
import type { StoryDraft, StoryGraph, StoryOffer } from '../storylines/model'
import { button, element, label } from './storylines-dom'

export function field(text: string, value: string | number, choices?: string[], multiline = false) {
  const part = element('label', text, 'story-field')
  const input = choices ? element('select') : multiline ? element('textarea') : element('input')
  if (input instanceof HTMLSelectElement) {
    for (const choice of choices!) input.add(new Option(label(choice), choice))
  }
  if (input instanceof HTMLInputElement && typeof value === 'number') {
    input.type = 'number'
    input.required = true
  }
  input.value = String(value)
  part.append(input)
  return { part, input }
}

function prerequisites(title: string, selected: string[], graph: StoryGraph, id: string) {
  const details = element('details')
  const summary = element('summary', title)
  details.append(summary)
  const options = graph.nodes.filter((node) => node.kind === 'favor' && node.id !== id)
  const values = () => [...details.querySelectorAll('input:checked')].map((item) => (item as HTMLInputElement).value)
  for (const node of options) {
    const row = element('label', label(node.resident ?? '') + ' · ' + node.title)
    const input = element('input')
    input.type = 'checkbox'
    input.value = node.id
    input.checked = selected.includes(node.id)
    row.prepend(input)
    details.append(row)
  }
  const update = () => {
    summary.textContent = title + ' (' + values().length + ')'
  }
  details.onchange = update
  update()
  return { details, values }
}

export function editStory(draft: StoryDraft, graph: StoryGraph, resident: string, current: StoryOffer | undefined, apply: (draft: StoryDraft, id: string) => void) {
  const form = element('form')
  form.setAttribute('aria-label', 'Edit favor')
  const offer = current ?? newStoryOffer(resident, resident + '-')
  const heading = element('h2', label(resident) + (current ? ' · Edit favor' : ' · New favor'))
  const id = field('Permanent ID', offer.id)
  const title = field('Title', offer.title)
  const coins = field('Coins', offer.coins)
  const goods = field('Supply', offer.goods ?? 'fish', ['fish', 'carrots'])
  const quantity = field('Quantity', offer.quantity ?? 1)
  const text = field('Offer', offer.offer, undefined, true)
  const reminder = field('Reminder', offer.reminder, undefined, true)
  const detail = field('Crew guide', offer.detail, undefined, true)
  const next = field('Next step', offer.next, undefined, true)
  form.append(heading)
  if (!current) form.append(id.part)
  const objective = element('div', '', 'story-row')
  objective.append(coins.part)
  if (offer.goods) {
    const published = storyDraft().offers.some((row) => row.id === offer.id)
    goods.input.disabled = quantity.input.disabled = published
    objective.append(goods.part, quantity.part)
  }
  form.append(title.part, objective, element('h3', 'Offer conditions'))
  const gates = element('div', '', 'story-row')
  const stop = field('Visit', offer.gates.stop, ['any', 'home', 'work'])
  const trust = field('Extra trust gate', offer.gates.trust)
  const from = field('From hour', offer.gates.from)
  const until = field('Until hour', offer.gates.until)
  gates.append(stop.part, trust.part, from.part, until.part)
  const all = prerequisites('Keep all selected favors', offer.gates.all, graph, offer.id)
  const any = prerequisites('Keep at least one selected favor', offer.gates.any, graph, offer.id)
  const currentNode = graph.nodes.find((node) => node.id === offer.id)
  if (currentNode) {
    form.append(element('p', 'Current requirements · ' + currentNode.conditions.join(' '), 'fixed-rules'))
  }
  form.append(gates, element('p', 'Use whole hours from 0 to 24. Zero adds no trust requirement. Game rules and outdoor visiting hours still apply.'), all.details, any.details)
  form.append(element('h3', 'Dialogue & guide'), element('p', 'Ask for one thing. Keep the reminder short and add a hint if useful.'))
  for (const { part, input } of [text, reminder]) {
    const count = element('small')
    const update = () => {
      count.textContent = input.value.length + ' characters'
    }
    input.oninput = update
    update()
    part.append(count)
    form.append(part)
  }
  if (offer.id === 'wren-swell') form.append(element('p', 'Leave the guide and next step blank for instructions that change with the gate repair.'))
  form.append(detail.part, next.part)
  function candidate() {
    const entry: StoryOffer = {
      ...offer,
      id: id.input.value,
      title: title.input.value,
      coins: Number(coins.input.value),
      detail: detail.input.value,
      next: next.input.value,
      offer: text.input.value,
      reminder: reminder.input.value,
      gates: {
        stop: stop.input.value as StoryOffer['gates']['stop'],
        trust: Number(trust.input.value),
        from: Number(from.input.value),
        until: Number(until.input.value),
        all: all.values(),
        any: any.values(),
      },
    }
    if (offer.goods) {
      entry.goods = goods.input.value as StoryOffer['goods']
      entry.quantity = Number(quantity.input.value)
    }
    const offers = current ? draft.offers.map((row) => row.id === current.id ? entry : row) : [...draft.offers, entry]
    return { ...draft, offers }
  }
  openForm(form, candidate, (edited) => apply(edited, id.input.value))
}

export function openForm(form: HTMLFormElement, read: () => StoryDraft, apply: (draft: StoryDraft) => void) {
  const modal = element('dialog')
  const heading = form.querySelector('h2')!
  heading.id = 'story-editor-title'
  modal.setAttribute('aria-labelledby', heading.id)
  const footer = element('footer')
  const issues = element('div')
  issues.setAttribute('role', 'status')
  const accept = element('button', 'Apply to draft', 'gold')
  footer.append(issues, button('Cancel', () => modal.close()), accept)
  form.append(footer)
  modal.append(form)
  document.body.append(modal)
  modal.onclose = () => modal.remove()
  function validate() {
    const edited = read()
    const diagnostics = validateStoryDraft(edited)
    issues.replaceChildren(...diagnostics.map((item) => element('p', item.path + ' · ' + item.message)))
    return diagnostics.some((item) => item.severity === 'error') ? undefined : edited
  }
  form.oninput = () => {
    validate()
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    const edited = validate()
    if (!edited) return
    modal.close()
    apply(edited)
  }
  modal.showModal()
}
