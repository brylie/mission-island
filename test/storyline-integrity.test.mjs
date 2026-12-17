import assert from 'node:assert/strict'
import { readdirSync, statSync } from 'node:fs'
import test from 'node:test'
import { storyDraft, storyFilenames } from '../src/storylines/authoring.ts'
import { storyGraph } from '../src/storylines/graph.ts'
import { westSteps } from '../src/storylines/west-track.ts'
import { goldfinchRules } from '../src/storylines/scenes.ts'

test('each editable story has a registered source, including every tour stop and scene control', () => {
  const root = 'src/worlds/starter/storylines/'
  assert.deepEqual(readdirSync(root).filter((file) => file.endsWith('.json')).sort(), [...storyFilenames].sort())
  const draft = storyDraft()
  const expected = new Map()
  for (const { id, resident } of draft.offers) expected.set(id, resident + '.json')
  for (const { id, resident } of draft.remarks) expected.set('remark:' + id, resident + '-talk.json')
  for (const { id } of draft.board) expected.set('order:' + id, 'board.json')
  const { nodes, edges } = storyGraph(draft)
  for (const [career, stops] of Object.entries(draft.tours)) {
    const tour = stops[0].slice(0, stops[0].lastIndexOf(':'))
    for (const id of [tour, ...stops]) expected.set(id, career + '-tour.json')
    for (const id of stops) assert.ok(nodes.find((node) => node.id === id)?.layoutSource, id)
  }
  // Inspect the lead-required branch so the optional clue also has an incoming or outgoing link.
  const scene = goldfinchRules({ ...draft.scenes.goldfinch, encounter: 'ines' })
  for (const id of scene.links().flatMap(({ from, to }) => [from, to])) {
    if (id.startsWith('goldfinch:')) expected.set(id, 'goldfinch.json')
  }
  for (const step of westSteps) {
    if (step !== 'busy') expected.set('west-track:' + step, 'west-track.json')
  }
  assert.deepEqual(new Set(expected.values()), new Set(storyFilenames))
  const ids = new Set(nodes.map(({ id }) => id))
  assert.equal(ids.size, nodes.length)
  for (const { id, source, layoutSource, editable } of nodes) {
    assert.ok(statSync(source).isFile(), id)
    if (layoutSource) assert.ok(statSync(layoutSource).isFile(), id)
    assert.equal(Boolean(editable), expected.has(id), id)
    assert.equal(source.startsWith(root), Boolean(editable), id)
    if (editable) assert.equal(source, root + expected.get(id), id)
  }
  for (const id of expected.keys()) assert.ok(ids.has(id), id)
  const links = new Set()
  for (const { from, to, kind } of edges) {
    const key = [from, kind, to].join(' ')
    assert.ok(ids.has(from) && ids.has(to) && !links.has(key), key)
    links.add(key)
  }
})
