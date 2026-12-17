import assert from 'node:assert/strict'
import test from 'node:test'
import { joinStoryFiles, parseStoryDraft, splitStoryFiles, storyDraft } from '../src/storylines/authoring.ts'
import { storyGraph } from '../src/storylines/graph.ts'
import { queryStory } from '../src/storylines/query.ts'
import { westTrack, westTrackStep } from '../src/storylines/west-track.ts'
import { westBends, westPine } from '../src/west-walk.ts'

const ready = { phase: 'idle', roadClear: true, invited: true, markers: 2, dawns: 3, hour: 20, busy: false }
const sample = (facts, scene = westTrack) => westTrackStep({ ...ready, ...facts }, scene)

test('edited west track timings, words and outcomes drive both preview and graph', () => {
  const draft = storyDraft()
  Object.assign(draft.scenes['west-track'], { from: 20, until: 21, dawns: 3, call: 'Can you see my light?', walks: 'patrol' })
  const reloaded = joinStoryFiles(splitStoryFiles(draft))
  const scene = reloaded.scenes['west-track']
  assert.deepEqual(sample({}, scene), { step: 'call', line: scene.call, reason: '' })
  assert.match(sample({ dawns: 2 }, scene).reason, /1 more dawn/)
  for (const hour of [19.99, 21, 0]) assert.equal(sample({ hour }, scene).step, 'wait')
  assert.equal(sample({ busy: true }, scene).step, 'busy')
  assert.equal(sample({ phase: 'help', busy: true, hour: 5 }, scene).step, 'meet')
  assert.equal(sample({ phase: 'guiding', busy: true, hour: 5 }, scene).step, 'guide')
  const graph = storyGraph(reloaded)
  const call = graph.nodes.find((node) => node.id === 'west-track:call')
  assert.equal(call.starts, scene.call)
  assert.match(call.timing, /3 dawns.*20:00–21:00/)
  assert.deepEqual(call.places[0], { ...westPine, name: 'Split pine' })
  const route = queryStory(graph, { id: call.id, direction: 'before' })
  assert.ok(route.nodes.some(({ id }) => id === 'starter:fire'))
  assert.ok(!route.nodes.some(({ kind }) => kind === 'favor'))
  for (const [walks, expected] of [['patrol', ['patrol']], ['either', ['patrol', 'thanks']]]) {
    scene.walks = walks
    const { edges } = storyGraph(reloaded)
    assert.deepEqual(edges.filter(({ to }) => to === 'west-track:practice').map(({ from }) => from), expected.map((id) => 'west-track:' + id))
    assert.equal(sample({ phase: 'done', hour: 6 }, scene).step, walks === 'either' ? 'practice' : 'thanks')
    assert.equal(sample({ phase: 'patrol', hour: 6 }, scene).step, 'practice')
    assert.equal(sample({ phase: 'patrol', hour: 18 }, scene).step, 'patrol')
    assert.equal(sample({ phase: 'patrol', hour: 9, busy: true }, scene).step, 'busy')
    assert.equal(sample({ phase: 'practice', hour: 22 }, scene).step, 'meet')
  }
})

test('the two trail choices are made in order at the same bends used in play', () => {
  assert.equal(sample({ roadClear: false }).step, 'road')
  assert.equal(sample({ invited: false }).step, 'lead')
  const graph = storyGraph()
  for (const [markers, bend] of westBends.entries()) {
    const { step } = sample({ markers })
    const node = graph.nodes.find(({ id }) => id === 'west-track:' + step)
    assert.equal(node.title, bend.name)
    assert.deepEqual(node.places.map(({ x, z }) => ({ x, z })), bend.spots)
  }
})

test('legacy exports gain the installed trail and malformed new scenes are rejected', () => {
  const old = storyDraft()
  delete old.scenes['west-track']
  assert.deepEqual(parseStoryDraft(JSON.stringify(old)).draft.scenes['west-track'], westTrack)
  for (const change of [{ dawns: 0 }, { dawns: 31 }, { from: 19.5 }, { until: 25 }, { from: 20, until: 20 }, { walks: 'never' }, { call: '' }, { meet: '“No”' }, { hidden: true }]) {
    const bad = storyDraft()
    Object.assign(bad.scenes['west-track'], change)
    assert.equal(parseStoryDraft(JSON.stringify(bad)).diagnostics[0].path, 'scenes.west-track')
  }
})

test('a signal is a repeatable aside on either turn and never gates the shelter', () => {
  const draft = storyDraft()
  draft.scenes['west-track'].signal = 'Stay there for a photo!'
  const scene = joinStoryFiles(splitStoryFiles(draft)).scenes['west-track']
  const graph = storyGraph(draft)
  const signal = 'west-track:signal'
  const { nodes } = queryStory(graph, { id: 'west-track:guide', related: true })
  const beat = nodes.find(({ id }) => id === signal)
  assert.equal(beat.repeat, true)
  assert.match(beat.conditions.join(), /can press E.*wait with Jo/)
  assert.deepEqual(beat.places.map(({ x, z }) => ({ x, z })), westBends.flatMap(({ spots }) => spots))
  assert.equal(beat.starts, scene.signal)
  assert.deepEqual(sample({ phase: 'guiding', signaling: true, busy: true, hour: 5 }, scene), { step: 'signal', line: beat.starts, reason: '' })
  assert.equal(sample({ phase: 'guiding', signaling: false }, scene).step, 'guide')
  assert.equal(sample({ phase: 'practice', signaling: true }, scene).step, 'meet')
  const before = queryStory(graph, { id: 'west-track:thanks', direction: 'before' })
  assert.ok(!before.nodes.some(({ id }) => id === signal))
})

test('drafts from before signaling keep the author’s lines and gain just the new one', () => {
  const draft = storyDraft()
  const scene = draft.scenes['west-track']
  scene.guide = 'Let’s go!'
  delete scene.signal
  assert.deepEqual(parseStoryDraft(JSON.stringify(draft)).draft.scenes['west-track'], { ...scene, signal: westTrack.signal })
  scene.signal = ''
  assert.equal(parseStoryDraft(JSON.stringify(draft)).diagnostics[0].path, 'scenes.west-track')
})
