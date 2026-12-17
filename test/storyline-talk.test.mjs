import assert from 'node:assert/strict'
import test from 'node:test'
import { chooseRemark, fits } from '../src/residents/remarks.ts'
import { joinStoryFiles, parseStoryDraft, serializeStoryDraft, splitStoryFiles, storyDraft, storyResidents, validateStoryDraft } from '../src/storylines/authoring.ts'
import { storyGraph } from '../src/storylines/graph.ts'
import { queryStory } from '../src/storylines/query.ts'
import { remarkScripts, sharedRemarks } from '../src/worlds/starter/island-remarks.ts'

test('Kit and shared lines round trip into the weighted game picker and can link in a loop', () => {
  const draft = storyDraft()
  const kit = {
    id: 'kit-storm',
    resident: 'kit',
    text: 'Mind the wet planks, {listener}.',
    rain: true,
    hours: [17, 7],
    weight: 10,
    stop: ['walking'],
    tier: ['trusted'],
    standing: ['steady'],
    related: ['remark:island-lantern', 'kit-sail'],
  }
  const island = { id: 'island-lantern', resident: 'island', text: 'Who lit that lantern?', related: ['remark:kit-storm'] }
  draft.remarks.push(kit, island)
  const files = splitStoryFiles(draft)
  const restored = joinStoryFiles(files)
  assert.deepEqual(splitStoryFiles(restored), files)
  assert.ok(sharedRemarks(restored).some((line) => line.text === island.text))
  const speaker = storyResidents(restored).find(({ id }) => id === 'kit')
  const line = speaker.remarks.find(({ text }) => text === kit.text)
  const context = { listener: 'Rae', rain: 1, hour: 18, stop: 'walking', tier: 'trusted', standing: 'steady' }
  assert.equal(fits(line, context), true)
  assert.equal(fits(line, { ...context, hour: 6 }), true)
  for (const patch of [{ hour: 7 }, { rain: 0 }, { tier: 'familiar' }, { stop: 'home' }, { standing: 'wary' }]) {
    assert.equal(fits(line, { ...context, ...patch }), false)
  }
  const draws = Array.from({ length: 64 }, (_, seed) => chooseRemark(speaker, [], context, seed))
  assert.ok(draws.some(({ text }) => text === 'Mind the wet planks, Rae.'))
  const graph = storyGraph(restored)
  const links = graph.edges.filter(({ from }) => from === 'remark:kit-storm')
  assert.deepEqual(links.map((edge) => edge.to), kit.related)
  assert.ok(links.every((edge) => edge.kind === 'related'))
  assert.deepEqual(queryStory(graph, { id: 'remark:kit-storm', direction: 'both' }).nodes.map(({ id }) => id), ['remark:kit-storm'])
})

test('changing shared speech keeps the protected event predicate and its explanation', () => {
  const draft = storyDraft()
  const praise = draft.remarks.find(({ id }) => id === 'island-praise')
  praise.text = 'Just listen to that smooth hinge.'
  const restored = parseStoryDraft(serializeStoryDraft(draft)).draft
  const line = sharedRemarks(restored).find(({ text }) => text === praise.text)
  const node = storyGraph(restored).nodes.find(({ id }) => id === 'remark:island-praise')
  assert.equal(node.script, remarkScripts[praise.id].label)
  assert.equal(line.when, remarkScripts[praise.id].when)
  const state = { residents: { wren: { kept: ['wren-gate'] } }, gateRepair: {} }
  assert.equal(fits(line, { resident: { id: 'kit' }, state }), true)
  assert.equal(fits(line, { resident: { id: 'wren' }, state }), false)
  state.gateRepair.swelling = 'swollen'
  assert.equal(fits(line, { resident: { id: 'kit' }, state }), false)
})

test('reject invalid lines, duplicate identities, bad filters, broken links and injected scripts', () => {
  for (const invalid of [
    { text: '' },
    { text: 'A\nB' },
    { text: 'x'.repeat(161) },
    { text: '{constructor}' },
    { text: '{hey' },
    { weight: 0 },
    { weight: 1.2 },
    { weight: 11 },
    { hours: [12, 12] },
    { hours: [9, 25] },
    { hours: [-1, 0] },
    { hours: [9, 10, 11] },
    { rain: 'yes' },
    { stop: [] },
    { stop: ['work', 'work'] },
    { standing: ['helpful'] },
    { tier: ['friend'] },
    { id: 'kit-bell' },
    { id: 'mara-test' },
    { related: ['remark:kit-test'] },
    { related: ['kit-sail', 'kit-sail'] },
    { related: ['nonexistent'] },
    { when: 'always' },
    { script: 'island-praise' },
    { resident: 'unknown' },
  ]) {
    const draft = storyDraft()
    draft.remarks.push({ id: 'kit-test', resident: 'kit', text: 'Hello, {listener}.', ...invalid })
    assert.ok(validateStoryDraft(draft).length, JSON.stringify(invalid))
    assert.equal(parseStoryDraft(JSON.stringify(draft)).draft, undefined)
  }
  const draft = storyDraft()
  draft.remarks = draft.remarks.filter((line) => line.id !== 'island-praise')
  assert.throws(() => splitStoryFiles(draft), /island-praise/)
})
