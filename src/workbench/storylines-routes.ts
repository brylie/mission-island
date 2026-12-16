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

function sceneForm(draft: StoryDraft, apply: Apply) {
  const form = element('form')
  const scene = draft.scenes.goldfinch
  const lead = field('Ines introduces Nell', scene.lead, undefined, true)
  const request = field('Nell asks for help', scene.request, undefined, true)
  const thanks = field('Nell thanks the crew', scene.thanks, undefined, true)
  form.append(element('h2', 'Ines & Nell'), element('p', 'Write one line up to 160 characters for each moment. The game adds the speaker’s name.'), lead.part, request.part, thanks.part)
  openForm(form, () => {
    const goldfinch = { lead: lead.input.value, request: request.input.value, thanks: thanks.input.value }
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
  const order = draft.board.find((item) => 'order:' + item.id === node.id)
  if (order) return button('Edit order', () => orderForm(draft, order, apply), 'gold')
  if (node.id === 'goldfinch:lead' || node.id === 'goldfinch:pull') return button('Edit dialogue', () => sceneForm(draft, apply), 'gold')
  for (const career of ['rescue', 'farming'] as const) {
    const header = career === 'rescue' ? 'tour:pickup' : 'tour:tractor'
    if (node.id === header || draft.tours[career].includes(node.id)) return button('Edit route', () => tourForm(draft, graph, career, apply), 'gold')
  }
}
