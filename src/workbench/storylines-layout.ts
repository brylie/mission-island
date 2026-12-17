import type { StoryEdge, StoryGraph, StoryNode } from '../storylines/model.ts'

export const cardWidth = 184
export const cardHeight = 72
const horizontalGap = 32
export const verticalGap = 50
const tipClearance = 3
const stem = 12
const step = cardHeight + verticalGap
const stride = cardWidth + horizontalGap
const margin = 24
const half = 0.5
const maxColumns = 4
const leadingSteps = 3

interface Position { x: number, y: number }
interface Card extends Position { node: StoryNode }
interface Link { edge: StoryEdge, path: string, pooled?: boolean }

function connector(a: Position, b: Position, width: number) {
  if (a.y === b.y && a.x + stride === b.x) return `M${a.x + cardWidth} ${a.y + cardHeight * half} h${horizontalGap - tipClearance}`
  const x = a.x + half * cardWidth
  const y = a.y + cardHeight
  const dest = b.x + half * cardWidth
  const turn = y + half * verticalGap
  const approach = b.y - half * verticalGap
  const tip = b.y - tipClearance
  const shoulder = b.y - stem
  const start = `M${x} ${y}`
  if (b.y - a.y === step) {
    return `${start} C${x} ${shoulder} ${dest} ${y} ${dest} ${shoulder} V${tip}`
  }
  // Turn in the space above/below each row and travel along the outer gutter.
  const side = x + dest > width ? width - half * margin : half * margin
  const leave = `C${x} ${turn + stem} ${side} ${turn - stem} ${side} ${turn + stem}`
  const join = `C${side} ${approach + stem} ${dest} ${approach - stem} ${dest} ${shoulder}`
  return `${start} ${leave} V${approach - stem} ${join} V${tip}`
}

// Keep parallel chains in the same lanes, even when the data lists one
// branch before another on alternate rows. Fan-outs still share the row.
function rowPositions(row: StoryNode[], edges: StoryEdge[], positions: Map<string, Card>, width: number) {
  const start = half * (width - row.length * stride + horizontalGap)
  const lanes = row.map((node) => {
    const parents = edges.filter((edge) => edge.to === node.id)
    const parent = parents.length === 1 ? positions.get(parents[0].from) : undefined
    return { node, x: parent?.x }
  })
  if (lanes.every(({ x }) => x !== undefined)) {
    lanes.sort((a, b) => a.x! - b.x!)
    if (lanes.every(({ x }, i) => !i || x! - lanes[i - 1].x! >= stride)) return lanes.map(({ node, x }) => ({ node, x: x! }))
  }
  return lanes.map(({ node }, i) => ({ node, x: start + i * stride }))
}

// Repeated awards on a route add to one XP total. Use the clear gutter
// between lanes instead of drawing a prerequisite arrow from every stop.
function xpGutter(cards: Card[], edges: StoryEdge[], width: number) {
  const target = cards.at(-1)
  if (!target?.node.xp?.threshold || cards.filter((card) => card.y === target.y).length !== 1) return
  const sources = new Set(edges.filter((edge) => edge.to === target.node.id && edge.kind === 'contributes').map((edge) => edge.from))
  const parents = cards.filter((card) => sources.has(card.node.id))
  if (new Set(parents.map((card) => card.y)).size <= 1) return
  const left = Math.min(...parents.map((card) => card.x))
  const center = left + half * cardWidth
  const x = center + (center > half * width ? -half : half) * stride
  if (x < margin || x > width - margin) return
  const start = parents[0].y
  const distance = (card: Card) => Math.abs(card.x + half * cardWidth - x)
  if (parents.some((card) => distance(card) !== half * stride)) return
  if (cards.some((card) => card.y >= start && card.y < target.y && distance(card) < half * stride)) return
  target.x = x - half * cardWidth
  return { target, x, path: `M${x} ${start + half * cardHeight} V${target.y - tipClearance}` }
}

// Offers show ownership, not a prerequisite. Priority affects selection among
// eligible offers. Keep both in the inspector, apart from progression arrows.
export function storyLayout(graph: StoryGraph) {
  const edges = graph.edges.filter((edge) => !['offers', 'priority', 'related'].includes(edge.kind))
  const remaining = new Set(graph.nodes)
  const rows: StoryNode[][] = []
  const placed = new Set<string>()
  while (remaining.size) {
    const blocked = new Set(edges.filter((edge) => !placed.has(edge.from)).map((edge) => edge.to))
    const ready = [...remaining].filter((node) => !blocked.has(node.id))
    // Cycles can represent recovery. Break the tie in stable source order.
    if (!ready.length) ready.push([...remaining][0])
    for (const node of ready) {
      remaining.delete(node)
      placed.add(node.id)
    }
    // Standalone entries need no vertical lane through neighboring branches.
    if (!rows.length && ready.length > maxColumns) {
      const linked = new Set(edges.map((edge) => edge.from))
      const standalone = ready.filter((node) => !linked.has(node.id))
      while (standalone.length) rows.push(standalone.splice(0, maxColumns))
      const roots = ready.filter((node) => linked.has(node.id))
      while (roots.length) rows.push(roots.splice(0, maxColumns))
    }
    else while (ready.length) rows.push(ready.splice(0, maxColumns))
  }
  // Fold a sequence that contributes to a common decision into its own row.
  const decision = rows[leadingSteps]?.[0]
  const lead = rows.slice(0, leadingSteps)
  if (decision && lead.every((row) => row.length === 1 && edges.some((edge) => edge.from === row[0].id && edge.to === decision.id))) {
    rows.splice(0, leadingSteps, lead.flat())
  }
  const width = Math.max(1, ...rows.map((row) => row.length)) * stride - horizontalGap + margin + margin
  const height = Math.max(1, rows.length) * step - verticalGap + margin + margin
  const cards: Card[] = []
  const positions = new Map<string, Card>()
  rows.forEach((row, index) => {
    rowPositions(row, edges, positions, width).forEach(({ node, x }) => {
      const card = { node, x, y: margin + index * step }
      cards.push(card)
      positions.set(node.id, card)
    })
  })
  const gutter = xpGutter(cards, edges, width)
  const links: Link[] = []
  for (const edge of edges) {
    const from = positions.get(edge.from)
    const to = positions.get(edge.to)
    if (!from || !to) continue
    if (gutter?.target === to && edge.kind === 'contributes') {
      const x = from.x < to.x ? from.x + cardWidth : from.x
      const y = from.y + half * cardHeight
      links.push({ edge, pooled: true, path: `M${x} ${y} H${gutter.x}` })
      continue
    }
    const clear = to.y > from.y + step && !cards.some((card) =>
      card.y > from.y && card.y < to.y && Math.abs(card.x - from.x) < half * cardWidth)
    const start = clear ? { x: from.x, y: to.y - step } : from
    const prefix = clear ? `M${from.x + half * cardWidth} ${from.y + cardHeight} V${start.y + cardHeight} ` : ''
    links.push({ edge, path: prefix + connector(start, to, width) })
  }
  return { cards, links, width, height, xpPath: gutter?.path }
}

export function linkColor(edge: StoryEdge) {
  if (edge.kind === 'recovery') return 'recovery'
  return edge.mode === 'any' || edge.kind === 'alternative' || edge.kind === 'outcome' ? 'choice' : 'progress'
}
