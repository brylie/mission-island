import type { StoryGraph } from '../storylines/model'
import { button, byId, element } from './storylines-dom'
import { storySymbol, symbol } from './storylines-symbols'
import { cardWidth, cardHeight, linkColor, storyLayout, verticalGap } from './storylines-layout'

const minFit = 0.78
const maxFit = 1.15
const zoomStep = 1.2
const minZoom = 0.35
const maxZoom = 2
const half = 0.5
const lineHeight = 19
const mobile = window.matchMedia('(max-width: 720px)')

function connectors(layout: ReturnType<typeof storyLayout>) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('aria-hidden', 'true')
  for (const kind of ['progress', 'choice', 'recovery']) {
    const marker = document.createElementNS(ns, 'marker')
    marker.id = kind
    marker.setAttribute('markerUnits', 'userSpaceOnUse')
    marker.setAttribute('markerWidth', '11')
    marker.setAttribute('markerHeight', '11')
    marker.setAttribute('refX', '10')
    marker.setAttribute('refY', '5.5')
    marker.setAttribute('orient', 'auto')
    const arrow = document.createElementNS(ns, 'path')
    arrow.setAttribute('d', 'M1 0.5 L10 5.5 L1 10.5 L2 5.5 Z')
    arrow.setAttribute('class', kind)
    marker.append(arrow)
    svg.append(marker)
  }
  if (layout.xpPath) {
    const total = document.createElementNS(ns, 'path')
    total.setAttribute('d', layout.xpPath)
    total.setAttribute('class', 'xp-total')
    svg.append(total)
  }
  for (const { path, edge, pooled } of layout.links) {
    const line = document.createElementNS(ns, 'path')
    const title = document.createElementNS(ns, 'title')
    title.textContent = edge.label
    line.append(title)
    line.setAttribute('d', path)
    line.setAttribute('class', pooled ? 'xp-total' : linkColor(edge))
    if (!pooled) line.setAttribute('marker-end', 'url(#' + linkColor(edge) + ')')
    svg.append(line)
  }
  return svg
}

export function createDiagram(select: (id: string) => void) {
  const plot = byId('plot')
  const drawing = byId('drawing')
  const paper = byId('paper')
  let scale = 1
  let layout = storyLayout({ nodes: [], edges: [] })
  let list = false
  let auto = true

  function zoom(next: number, automatic = false) {
    auto = automatic
    if (list) return
    scale = Math.max(minZoom, Math.min(next, maxZoom))
    drawing.style.transform = `scale(${scale})`
    paper.style.width = layout.width * scale + 'px'
    paper.style.height = layout.height * scale + 'px'
    const selected = drawing.querySelector('[aria-current=true]')
    selected?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  function fit() {
    return Math.min(maxFit, plot.clientWidth / layout.width, plot.clientHeight / layout.height)
  }

  byId('minus').onclick = () => zoom(scale / zoomStep)
  byId('plus').onclick = () => zoom(scale * zoomStep)
  byId('fit').onclick = () => zoom(fit())
  const toggle = byId('list')
  toggle.onclick = () => {
    list = !list
    toggle.textContent = list ? 'Diagram' : 'List'
    toggle.setAttribute('aria-pressed', String(list))
    plot.classList.toggle('as-list', list)
    for (const id of ['plus', 'minus', 'fit']) byId<HTMLButtonElement>(id).disabled = list
    if (!list) zoom(Math.max(minFit, fit()), true)
    drawing.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  if (mobile.matches) toggle.click()
  mobile.onchange = () => {
    if (mobile.matches !== list) toggle.click()
  }
  new ResizeObserver(() => {
    if (auto) zoom(Math.max(minFit, fit()), true)
  }).observe(plot)

  // Native keyboard and touch scrolling; drag the paper with a mouse.
  plot.onpointerdown = (event) => {
    if (event.pointerType !== 'mouse' || (event.target as Element).closest('button')) return
    plot.setPointerCapture(event.pointerId)
    const left = plot.scrollLeft
    const top = plot.scrollTop
    plot.onpointermove = (move) => plot.scrollTo(left + event.clientX - move.clientX, top + event.clientY - move.clientY)
  }
  plot.onlostpointercapture = () => {
    plot.onpointermove = null
  }

  return (graph: StoryGraph, id: string, reset: boolean) => {
    const focused = drawing.contains(document.activeElement)
    layout = storyLayout(graph)
    drawing.style.width = layout.width + 'px'
    drawing.style.height = layout.height + 'px'
    drawing.replaceChildren(connectors(layout))
    for (const { node, x, y } of layout.cards) {
      const card = button('', () => select(node.id), 'story-card ' + node.kind)
      card.style.cssText = `left:${x}px;top:${y}px;width:${cardWidth}px;height:${cardHeight}px`
      card.setAttribute('aria-current', String(node.id === id))
      const status = element('small')
      status.append(storySymbol(node.kind))
      const xp = node.xp?.threshold ? ' · ' + node.xp.threshold + ' XP' : node.xp?.amount ? ' · +' + node.xp.amount + ' XP' : ''
      status.append(node.kind + xp)
      if (node.repeat) {
        status.append(symbol('repeat'))
        card.setAttribute('aria-label', node.kind + xp + ' · Repeatable · ' + node.title)
      }
      card.append(status, element('strong', node.title))
      card.title = node.title + ' · ' + node.starts
      drawing.append(card)
      const incoming = layout.links.filter((link) => link.edge.to === node.id)
      if (incoming.length) {
        const parents = new Set(incoming.map(({ edge }) => layout.cards.find((item) => item.node.id === edge.from)?.node.title))
        card.append(element('span', 'From ' + [...parents].join(' · '), 'origins'))
      }
      if (incoming.some((link) => link.pooled)) {
        const caption = element('span', 'XP from ' + incoming.length + ' sources', 'condition xp-total')
        caption.style.left = x + half * cardWidth + 'px'
        caption.style.top = y - half * verticalGap - lineHeight * half + 'px'
        drawing.append(caption)
        continue
      }
      const grouped = incoming.find(({ edge }) => edge.mode === 'count')
      if (grouped) {
        const { edge } = grouped
        const caption = element('span', edge.label + ' × ' + String(edge.count), 'condition ' + linkColor(edge))
        caption.style.left = x + half * cardWidth + 'px'
        caption.style.top = y - half * verticalGap - lineHeight * half + 'px'
        drawing.append(caption)
        continue
      }
      if (incoming.length !== 1) continue
      const { edge } = incoming[0]
      const from = layout.cards.find((card) => card.node.id === edge.from)!
      if (from.y >= y || (from.x !== x && edge.kind !== 'outcome')) continue
      const note = element('span', edge.label, 'condition ' + linkColor(edge))
      note.style.left = x + half * cardWidth + 'px'
      note.style.top = half * (from.y + cardHeight + y - lineHeight) + 'px'
      note.title = edge.label
      drawing.append(note)
    }
    if (!graph.nodes.length) drawing.append(element('p', 'No matching stories.'))
    zoom(reset || auto ? Math.max(minFit, fit()) : scale, reset || auto)
    const selected = drawing.querySelector<HTMLElement>('[aria-current=true]')
    if (list && selected && reset) plot.scrollTop = selected.offsetTop - paper.offsetTop - half * (plot.clientHeight - selected.offsetHeight)
    if (focused) selected?.focus({ preventScroll: true })
  }
}
