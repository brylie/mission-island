import { westAction } from './storylines-west'
import type { StoryDraft, StoryGraph, StoryNode, StoryOrder, StoryTours } from '../storylines/model'
import { button, element, label } from './storylines-dom'
import { field, openForm } from './storylines-editor'

type Apply = (draft: StoryDraft) => void

function orderForm(draft: StoryDraft, order: StoryOrder, apply: Apply) {
  const form = element('form')
  const title = field('Order title', order.title)
  const coins = field('Crew coins', order.coins)
  form.append(element('h2', 'Edit board order'), title.part, coins.part, element('p', 'The delivery location, cargo and completion rules stay the same.'))
  openForm(form, () => {
    const updated = { ...order, title: title.input.value, coins: Number(coins.input.value) }
    return { ...draft, board: draft.board.map((item) => item === order ? updated : item) }
  }, apply)
}

const encounterLabels = { ines: 'After talking to Ines', explore: 'By exploring' }
const concertLabels = { 'next-dawn': 'Next dawn', 'on-report': 'On report' }

function sceneChoice<T extends string>(title: string, name: string, labels: Record<T, string>, selected: T) {
  const part = element('fieldset', '', 'scene-choice')
  part.append(element('legend', title))
  const options = (Object.keys(labels) as T[]).map((value) => {
    const row = element('label', labels[value])
    const radio = element('input')
    radio.type = 'radio'
    radio.name = name
    radio.value = value
    radio.checked = value === selected
    row.prepend(radio)
    part.append(row)
    return { value, radio }
  })
  return { part, read: () => options.find(({ radio }) => radio.checked)!.value }
}

function sceneForm(draft: StoryDraft, apply: Apply) {
  const form = element('form', '', 'scene-form')
  const scene = draft.scenes.goldfinch
  const encounter = sceneChoice('Meet Nell', 'encounter', encounterLabels, scene.encounter)
  const concert = sceneChoice('Market concert', 'concert', concertLabels, scene.concert)
  const lead = field('Ines introduces Nell', scene.lead, undefined, true)
  const request = field('Nell asks for help', scene.request, undefined, true)
  const thanks = field('Nell thanks the crew', scene.thanks, undefined, true)
  form.append(element('h2', 'Ines & Nell'), encounter.part, concert.part)
  form.append(element('p', 'Exploring makes Ines’s clue optional. The crew must still free the cart and report back to Ines.', 'fixed-rules'))
  form.append(element('h3', 'Dialogue'), element('p', 'Up to 160 characters per line. The game adds the speaker’s name.'), lead.part, request.part, thanks.part)
  form.append(element('p', 'Apply to preview the path. Save to project changes the game after restart.'))
  openForm(form, () => {
    const goldfinch = {
      ...scene,
      encounter: encounter.read(),
      concert: concert.read(),
      lead: lead.input.value,
      request: request.input.value,
      thanks: thanks.input.value,
    }
    return { ...draft, scenes: { ...draft.scenes, goldfinch } }
  }, apply)
}

function tourForm(draft: StoryDraft, graph: StoryGraph, career: keyof StoryTours, apply: Apply) {
  const form = element('form')
  const stops = [...draft.tours[career]]
  const list = element('ol', '', 'tour-stops')
  const last = stops.length - 1
  const status = element('p')
  status.setAttribute('role', 'status')
  form.append(element('h2', label(career) + ' practice route'), element('p', 'Saving a new order restarts this tour. Drivers keep their XP. The last stop is the return trip.', 'fixed-rules'), list, status)
  function show() {
    list.replaceChildren()
    for (const [index, id] of stops.entries()) {
      const row = element('li')
      const title = graph.nodes.find((node) => node.id === id)?.title ?? id
      row.append(element('span', title))
      function move(delta: number) {
        const to = index + delta
        if (to < 0 || to >= last || index === last) return
        stops[index] = stops[to]
        stops[to] = id
        show()
        const next = list.children[to].querySelectorAll('button')
        const preferred = delta < 0 ? next[0] : next[1]
        if (preferred.disabled) list.children[to].querySelector('button:enabled')?.scrollIntoView({ block: 'nearest' })
        const focus = preferred.disabled ? list.children[to].querySelector<HTMLButtonElement>('button:enabled') : preferred
        focus?.focus()
        status.textContent = title + ' is now stop ' + (to + 1) + '.'
      }
      if (index === last) row.append(element('small', 'Fixed return'))
      else {
        const earlier = button('Earlier', () => move(-1))
        const later = button('Later', () => move(1))
        earlier.disabled = index === 0
        later.disabled = index + 1 === last
        earlier.setAttribute('aria-label', 'Earlier · ' + title)
        later.setAttribute('aria-label', 'Later · ' + title)
        row.append(earlier, later)
      }
      list.append(row)
    }
  }
  show()
  openForm(form, () => ({ ...draft, tours: { ...draft.tours, [career]: stops } }), apply)
}

export function projectAction(draft: StoryDraft, graph: StoryGraph, node: StoryNode, apply: Apply) {
  if (!node.editable) return
  if (node.source.endsWith('/west-track.json')) return westAction(draft, node.id, apply)
  const order = draft.board.find((item) => 'order:' + item.id === node.id)
  if (order) return {
    button: button('Edit order', () => orderForm(draft, order, apply), 'gold'),
    note: 'Edit title and pay. Cargo and destination are fixed.',
  }
  if (node.source.endsWith('/goldfinch.json')) {
    const { encounter, concert } = draft.scenes.goldfinch
    return {
      button: button('Edit scene', () => sceneForm(draft, apply), 'gold'),
      note: 'Meet Nell · ' + encounterLabels[encounter] + '\nMarket concert · ' + concertLabels[concert] + '\nCart physics and the report to Ines are fixed.',
    }
  }
  for (const career of ['rescue', 'farming'] as const) {
    if (node.source.endsWith('/' + career + '-tour.json')) return {
      button: button('Edit route', () => tourForm(draft, graph, career, apply), 'gold'),
      note: 'Edit stop order. Locations and driving rules are fixed.',
    }
  }
}
