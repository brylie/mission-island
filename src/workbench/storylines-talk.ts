import { remarkAdvisories } from '../storylines/remark-advice'
import { hoursPerDay } from '../weather'
import type { StoryDraft, StoryGraph, StoryNode, StoryRemark } from '../storylines/model'
import { button, byId, element, label } from './storylines-dom'
import { field, openForm } from './storylines-editor'
import { symbol } from './storylines-symbols'

function speakers(graph: StoryGraph) {
  return ['island', ...new Set(graph.nodes.flatMap((node) => node.kind === 'resident' && node.resident ? [node.resident] : []))]
}

function speaker(id: string) {
  return id === 'island' ? 'Shared island lines' : label(id)
}

export function talkList(graph: StoryGraph, lines: StoryNode[], resident: string | undefined, selected: string, filter: (owner: string) => void, select: (id: string) => void, add: () => void) {
  const controls = byId('path-controls')
  controls.hidden = false
  const picker = element('select')
  picker.setAttribute('aria-label', 'Speaker')
  picker.add(new Option('All speakers', ''))
  for (const owner of speakers(graph)) picker.add(new Option(speaker(owner), owner))
  picker.value = resident ?? ''
  picker.onchange = () => {
    const hadFocus = document.activeElement === picker
    filter(picker.value)
    if (hadFocus) controls.querySelector('select')?.focus({ preventScroll: true })
  }
  controls.replaceChildren(picker, button('+ New line', add, 'gold'))
  const list = byId('talk-lines')
  const focused = list.contains(document.activeElement)
  list.replaceChildren()
  for (const node of lines) {
    const row = button('', () => select(node.id))
    row.setAttribute('aria-current', String(node.id === selected))
    const owner = element('small')
    owner.append(symbol('speech'), speaker(node.resident!))
    row.append(owner, element('strong', node.title))
    if (node.conditions.length) row.append(element('span', node.conditions.join(' · ')))
    list.append(row)
  }
  if (!lines.length) list.append(element('p', 'No lines yet. Add one for this speaker.'))
  const current = list.querySelector<HTMLButtonElement>('[aria-current=true]')
  if (focused) current?.focus({ preventScroll: true })
  current?.scrollIntoView({ block: 'nearest' })
}

function checklist<T extends string>(title: string, options: T[], selected: T[] = []) {
  const part = element('fieldset', '', 'story-row')
  part.append(element('legend', title))
  const boxes = options.map((option) => {
    const field = element('label', label(option))
    const checkbox = element('input')
    checkbox.type = 'checkbox'
    checkbox.checked = selected.includes(option)
    field.prepend(checkbox)
    part.append(field)
    return { option, checkbox }
  })
  const values = () => boxes.filter(({ checkbox }) => checkbox.checked).map(({ option }) => option)
  return { part, values }
}

function relatedStories(graph: StoryGraph, current?: StoryRemark) {
  const part = element('details')
  const title = element('summary')
  const search = field('Find stories or lines', '')
  const list = element('div', '', 'related-picker')
  const selected = new Set(current?.related ?? [])
  part.append(title, search.part, list)
  function count() {
    title.textContent = 'Related stories · ' + selected.size + ' selected'
  }
  function show() {
    const text = search.input.value.toLowerCase()
    const matches = graph.nodes.filter((node) => node.id !== 'remark:' + current?.id && (node.id + ' ' + node.title).toLowerCase().includes(text))
    matches.sort((a, b) => Number(selected.has(b.id)) - Number(selected.has(a.id)))
    list.replaceChildren()
    for (const match of matches) {
      const row = element('label', match.id + ' · ' + match.title)
      const box = element('input')
      box.type = 'checkbox'
      box.checked = selected.has(match.id)
      box.oninput = () => {
        if (box.checked) selected.add(match.id)
        else selected.delete(match.id)
        count()
      }
      row.prepend(box)
      list.append(row)
    }
  }
  count()
  part.ontoggle = show
  search.input.oninput = show
  return { part, selected }
}

export function editLine(draft: StoryDraft, graph: StoryGraph, owner: string, apply: (draft: StoryDraft, id: string) => void, node?: StoryNode) {
  const current = draft.remarks.find((remark) => 'remark:' + remark.id === node?.id)
  const form = element('form')
  form.append(element('h2', current ? 'Edit small talk' : 'New line'))
  const who = field('Speaker', owner, speakers(graph))
  const id = field('Permanent ID', current?.id ?? owner + '-')
  if (current) form.append(element('h3', speaker(owner)))
  else {
    form.append(who.part, id.part)
    who.input.onchange = () => {
      id.input.value = who.input.value + '-' + id.input.value.slice(id.input.value.indexOf('-') + 1)
    }
  }
  const line = field('Spoken line', current?.text ?? '', undefined, true)
  const counter = element('small')
  line.input.oninput = () => {
    counter.textContent = line.input.value.length + ' / 160'
  }
  counter.textContent = line.input.value.length + ' / 160'
  form.append(line.part, counter, element('p', 'Keep it conversational. Use {hello}, {listener}, {today} or {sky} for a greeting, a name, the day or the weather.'))
  const rain = field('Weather', current?.rain === undefined ? 'any' : current.rain ? 'rain' : 'dry', ['any', 'rain', 'dry'])
  const weight = field('Weight', current?.weight ?? 1)
  const start = field('From hour', current?.hours?.[0] ?? 0)
  const end = field('Until hour', current?.hours?.[1] ?? hoursPerDay)
  const row = element('div', '', 'story-row')
  row.append(rain.part, weight.part, start.part, end.part)
  const stop = checklist('Place', ['home', 'work', 'walking'] as const, current?.stop)
  const tier = checklist('Trust', ['stranger', 'familiar', 'trusted'] as const, current?.tier)
  const standing = checklist('Standing', ['steady', 'wronged', 'wary'] as const, current?.standing)
  const related = relatedStories(graph, current)
  if (node?.script) form.append(element('p', 'Fixed game condition · ' + node.script, 'fixed-rules'))
  form.append(row, element('p', 'Higher weights make a line more likely. Hours may cross midnight. Leave boxes empty for any.'), stop.part, tier.part, standing.part, related.part)
  const advice = element('p', '', 'fixed-rules')
  advice.setAttribute('role', 'status')
  stop.part.after(advice)
  function candidate(): StoryDraft {
    const entry: StoryRemark = { id: id.input.value, resident: who.input.value, text: line.input.value }
    if (rain.input.value !== 'any') entry.rain = rain.input.value === 'rain'
    if (current?.weight || Number(weight.input.value) !== 1) entry.weight = Number(weight.input.value)
    if (current?.hours || start.input.value !== '0' || end.input.value !== String(hoursPerDay)) entry.hours = [Number(start.input.value), Number(end.input.value)]
    if (stop.values().length) entry.stop = stop.values()
    if (tier.values().length) entry.tier = tier.values()
    if (standing.values().length) entry.standing = standing.values()
    if (related.selected.size) entry.related = [...related.selected]
    const [warning] = remarkAdvisories(entry)
    advice.textContent = warning ? 'Tip · ' + warning.message : ''
    const remarks = current ? draft.remarks.map((item) => item.id === current.id ? entry : item) : [...draft.remarks, entry]
    return { ...draft, remarks }
  }
  candidate()
  openForm(form, candidate, (edited) => apply(edited, 'remark:' + id.input.value))
}
