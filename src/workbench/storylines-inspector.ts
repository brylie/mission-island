import type { StoryEdge, StoryGraph, StoryNode, StoryOffer, StoryRemark } from '../storylines/model'
import { remarkAdvisories } from '../storylines/remark-advice'
import { symbol } from './storylines-symbols'
import { button, byId, element, label } from './storylines-dom'

interface Actions {
  projectAction?: { button: HTMLButtonElement, note: string, preview?: HTMLElement }
  remark?: StoryRemark
  select: (id: string) => void
  focus: () => void
  editLine: () => void
  talk: () => void
  career: (career: string) => void
  edit: (offer?: StoryOffer) => void
}

function venue(node: StoryNode, remark?: StoryRemark) {
  const places = node.places.map((place) => place.name)
  if (remark?.stop?.length !== 1) return places.join(' · ')
  // The resident profile lists the workplace first, then the home.
  const [work, home] = places
  if (remark.stop[0] === 'walking') return 'On the walk'
  return remark.stop[0] === 'work' ? work : home
}

function appendPreview(panel: HTMLElement, offer?: StoryOffer, preview?: HTMLElement) {
  if (preview) panel.append(preview)
  if (offer) {
    const replay = element('section')
    replay.id = 'story-replay'
    panel.append(replay)
  }
}

export function inspect(graph: StoryGraph, node: StoryNode, offer: StoryOffer | undefined, actions: Actions) {
  const panel = byId('details')
  panel.replaceChildren()
  panel.scrollTop = 0
  const head = element('header')
  const owner = node.resident ? label(node.resident) + ' · ' : ''
  head.append(element('small', owner + node.kind + ' · ' + (node.scope === 'crew' ? 'Shared' : 'Personal')), element('h2', node.title))
  const actionsRow = element('div', '', 'story-row')
  if (actions.projectAction) actionsRow.append(actions.projectAction.button)
  if (offer) actionsRow.append(button('Edit favor', () => actions.edit(offer), 'gold'))
  if (node.kind === 'remark') actionsRow.append(button('Edit line', actions.editLine, 'gold'))
  else {
    if (node.resident) actionsRow.append(button('+ Favor', () => actions.edit()))
    actionsRow.append(button('Focus path', actions.focus))
    if (node.kind === 'resident') actionsRow.append(button('Small talk', actions.talk))
  }
  head.append(actionsRow)
  if (actions.projectAction) head.append(element('p', actions.projectAction.note, 'authored-note'))
  panel.append(head)
  function section(title: string, lines: string[]) {
    if (!lines.length) return
    const part = element('section')
    part.append(element('h3', title))
    for (const text of lines) part.append(element('p', text))
    panel.append(part)
  }
  function link(edge: StoryEdge, id: string) {
    const target = graph.nodes.find((item) => item.id === id)!
    const action = button('', () => actions.select(id), 'path-link')
    const mode = edge.mode === 'count' ? 'Need ' + edge.count : edge.mode ?? edge.kind
    if (edge.kind === 'priority') {
      action.append(element('strong', target.title), element('span', edge.from === node.id ? 'Offered later if eligible' : 'Offered first if eligible'))
      return action
    }
    action.append(element('strong', target.title), element('span', label(mode) + ' · ' + edge.label))
    return action
  }
  const context = element('div', '', 'locations')
  const remark = actions.remark
  const place = venue(node, remark)
  if (place) {
    const where = element('p')
    where.append(symbol('pin'), element('span', place))
    context.append(where)
  }
  const when = element('p')
  const frequency = node.repeat ? 'Repeatable' : 'Once'
  const timing = node.timing.startsWith(frequency) ? node.timing : frequency + ' · ' + node.timing
  when.append(symbol('clock'), element('span', timing))
  context.append(when)
  if (node.careers.length) {
    for (const career of node.careers) context.append(button(label(career), () => actions.career(career)))
  }
  panel.append(context)
  if (remark) section('Schedule advice', remarkAdvisories(remark).map((item) => item.message))
  if (offer) panel.append(element('blockquote', offer.offer))
  else if (!node.editable && !actions.projectAction) panel.append(element('p', 'Defined in game code · Read only', 'locked'))
  if (node.starts !== offer?.offer) section('Start', [node.starts])
  section('Requirements', node.conditions)
  section(node.kind === 'remark' ? 'Selection' : 'Finish', [node.completion])
  section('Rewards', node.rewards)
  appendPreview(panel, offer, actions.projectAction?.preview)
  const associations = graph.edges.filter((edge) => edge.to === node.id || edge.from === node.id)
  const paths = associations.filter((edge) => !['offers', 'priority', 'related'].includes(edge.kind))
  function links(title: string, edges: StoryEdge[]) {
    if (!edges.length) return
    panel.append(element('h3', title), ...edges.map((edge) => link(edge, edge.from === node.id ? edge.to : edge.from)))
  }
  links('Leads here', paths.filter((edge) => edge.to === node.id))
  links('Where it leads', paths.filter((edge) => edge.from === node.id))
  const related = associations.filter((edge) => edge.kind === 'related')
  if (related.length) {
    const group = element('details', '', 'associations')
    const summary = element('summary', 'Related · ' + related.length)
    group.append(summary, ...related.map((edge) => link(edge, edge.from === node.id ? edge.to : edge.from)))
    group.open = node.kind === 'remark'
    head.append(group)
  }
  links('Resident & offer order', associations.filter((edge) => edge.kind === 'priority' || edge.kind === 'offers'))
  panel.append(element('code', node.source + ' · ' + node.id))
}
