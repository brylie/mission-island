import type { StoryEdge, StoryGraph, StoryNode } from './model.ts'

export interface StoryQuery {
  scene?: string
  id?: string
  resident?: string
  career?: string
  kind?: string
  place?: string
  text?: string
  direction?: 'before' | 'after' | 'both'
  depth?: number
  related?: boolean
}

function matches(node: StoryNode, query: StoryQuery) {
  const { id, resident, career, kind, place, text } = query
  if (query.scene && !node.source.endsWith('/' + query.scene + '.json')) return false
  if (id && node.id !== id) return false
  if (resident && node.resident !== resident) return false
  if (career && !node.careers.includes(career)) return false
  if (kind && node.kind !== kind) return false
  const names = node.places.map((site) => site.name)
  if (place && !names.some((name) => name.toLowerCase().includes(place.toLowerCase()))) return false
  if (!text) return true
  const values = [node.id, node.resident, node.kind, node.title, ...node.careers, ...names, node.starts, ...node.conditions, node.completion, node.timing, ...node.rewards]
  return values.some((value) => value?.toLowerCase().includes(text.toLowerCase()))
}

// Breadth first so a shorter alternative still reaches the requested depth.
// Informational links describe neighbors but never establish a progression path.
function walk(edges: StoryEdge[], seeds: string[], reverse: boolean, limit = Infinity) {
  const next = new Map<string, string[]>()
  for (const edge of edges) {
    if (edge.kind === 'related' || edge.kind === 'priority') continue
    const [from, to] = reverse ? [edge.to, edge.from] : [edge.from, edge.to]
    if (!next.has(from)) next.set(from, [])
    next.get(from)!.push(to)
  }
  const seen = new Set(seeds)
  let frontier = seeds
  for (let depth = 0; frontier.length && depth < limit; depth++) {
    const following: string[] = []
    for (const id of frontier) {
      for (const target of next.get(id) ?? []) {
        if (seen.has(target)) continue
        seen.add(target)
        following.push(target)
      }
    }
    frontier = following
  }
  return seen
}

// Match all filters, then expand in each direction separately. Reaching a
// common milestone does not drag in all its other branches. Keep source order.
export function queryStory(graph: StoryGraph, query: StoryQuery = {}): StoryGraph {
  const seeds = graph.nodes.filter((node) => matches(node, query)).map((node) => node.id)
  const ids = new Set(seeds)
  if (query.direction) {
    for (const reverse of [true, false]) {
      if (query.direction === (reverse ? 'after' : 'before')) continue
      for (const id of walk(graph.edges, seeds, reverse, query.depth)) ids.add(id)
    }
  }
  if (query.related) {
    // Read a snapshot so a related line cannot bring in its own neighbors.
    const selected = new Set(ids)
    for (const { from, to, kind } of graph.edges) {
      if (kind !== 'related') continue
      if (selected.has(from)) ids.add(to)
      if (selected.has(to)) ids.add(from)
    }
  }
  return {
    nodes: graph.nodes.filter((node) => ids.has(node.id)),
    edges: graph.edges.filter((edge) => ids.has(edge.from) && ids.has(edge.to)),
  }
}
