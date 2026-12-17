import assert from 'node:assert/strict'
import { test } from 'node:test'
import { previewOffer, storyDraft } from '../src/storylines/authoring.ts'
import { storyGraph } from '../src/storylines/graph.ts'
import { queryStory } from '../src/storylines/query.ts'
import { storyLayout } from '../src/workbench/storylines-layout.ts'
import { packStoryDraft, restoreStoryDraft } from '../src/workbench/storylines-storage.ts'

test('empty searches still give the diagram positive dimensions', () => {
  const { width, height } = storyLayout({ nodes: [], edges: [] })
  assert.ok(width > 0 && height > 0)
})

test('the studio draws Wren’s real path, showing choices and recovery separately from priority', () => {
  const view = queryStory(storyGraph(), { resident: 'wren' })
  view.nodes = view.nodes.filter((node) => node.kind !== 'resident')
  const { cards, links } = storyLayout(view)
  assert.equal(cards.length, view.nodes.length)
  assert.equal(new Set(cards.map(({ x, y }) => x + ',' + y)).size, cards.length)
  const before = cards.find(({ node }) => node.id === 'wren-swell')
  const choices = links.filter(({ edge }) => edge.from === before.node.id)
  assert.ok(choices.some(({ edge }) => edge.kind === 'outcome'))
  assert.ok(choices.some(({ edge }) => edge.to === 'wren-pie'))
  assert.ok(links.some(({ edge }) => edge.kind === 'recovery'))
  assert.ok(!links.some(({ edge }) => edge.kind === 'priority' || edge.kind === 'offers'))
  for (const { path } of links) assert.doesNotMatch(path, /NaN|undefined/)
})

test('the studio can display cycles, distinct roots and standalone stories', () => {
  const nodes = storyGraph().nodes.slice(0, 4)
  const [a, b, c, d] = nodes
  const edges = [
    { from: a.id, to: b.id, kind: 'requires' },
    { from: b.id, to: a.id, kind: 'recovery' },
  ]
  const { cards, links } = storyLayout({ nodes, edges })
  assert.deepEqual(cards.map(({ node }) => node), [c, d, a, b])
  assert.equal(links.length, edges.length)
})

test('project changes preserve the last draft as a recovery download without overwriting newer source', () => {
  const project = storyDraft()
  const draft = storyDraft()
  draft.offers[0].title += ' today'
  const saved = packStoryDraft(project, draft)
  assert.deepEqual(restoreStoryDraft(project, saved), { draft })
  assert.deepEqual(restoreStoryDraft(draft, saved), {})
  project.offers[0].title += ' tomorrow'
  const recovery = restoreStoryDraft(project, saved)
  assert.equal(recovery.draft, undefined)
  assert.deepEqual(JSON.parse(recovery.recovery), draft)
  assert.deepEqual(restoreStoryDraft(project, 'broken'), { recovery: 'broken' })
})

test('a late visit names the missing favors and keeps each unmet condition visible', () => {
  const draft = storyDraft()
  const graph = storyGraph(draft)
  const offer = draft.offers.find(({ id }) => id === 'wren-swell')
  const gates = { ...offer.gates, trust: 3, all: ['wren-gate'], any: ['wren-edging', 'wren-bench-lunch'] }
  const title = (id) => graph.nodes.find((node) => node.id === id).title
  const visit = { hour: 23, trust: 0, kept: [] }
  const sample = previewOffer({ ...offer, gates }, visit, title)
  assert.equal(sample.stop, 'indoors')
  assert.deepEqual(sample.reasons, [
    'Try another hour',
    'Reach trust 3',
    'Keep ' + title('wren-gate'),
    'Keep one of ' + title('wren-edging') + ', ' + title('wren-bench-lunch'),
  ])
  assert.ok(previewOffer({ ...offer, gates }, visit).reasons.includes('Keep wren-gate'))
})

test('practice routes keep parallel chains apart and pool XP without dropping contributing stops', () => {
  for (const career of ['rescue', 'farming']) {
    const graph = queryStory(storyGraph(), { career })
    const { cards, links, xpPath } = storyLayout(graph)
    const byId = new Map(cards.map((card) => [card.node.id, card]))
    const pooled = links.filter((link) => link.pooled)
    assert.equal(pooled.length, graph.edges.filter((edge) => edge.kind === 'contributes').length)
    assert.match(xpPath, /^M\d+ \d+ V\d+$/)
    for (const { edge, path } of pooled) {
      assert.match(path, /^M\d+ \d+ H\d+$/)
      assert.notEqual(byId.get(edge.from).x, byId.get(edge.to).x)
    }
    const route = storyDraft().tours[career].map((id) => byId.get(id))
    assert.equal(new Set(route.map(({ x }) => x)).size, 1)
    const paths = links.filter((link) => !link.pooled).map(({ edge }) => [byId.get(edge.from), byId.get(edge.to)])
    for (const [a, b] of paths) {
      for (const [c, d] of paths) {
        if (a.y === c.y && b.y === d.y && a.x < c.x) assert.ok(b.x <= d.x)
      }
    }
  }
})
