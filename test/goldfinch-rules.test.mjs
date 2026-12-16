import assert from 'node:assert/strict'
import test from 'node:test'
import { emptySong } from '../src/goldfinch.ts'
import { joinStoryFiles, parseStoryDraft, splitStoryFiles, storyDraft, validateStoryDraft } from '../src/storylines/authoring.ts'
import { storyGraph } from '../src/storylines/graph.ts'
import { goldfinchRules } from '../src/storylines/scenes.ts'
import { nextDawn } from '../src/weather.ts'

test('the same scene settings control exploration, the report and the concert in play and in the graph', () => {
  for (const encounter of ['ines', 'explore']) {
    for (const concert of ['next-dawn', 'on-report']) {
      const draft = storyDraft()
      Object.assign(draft.scenes.goldfinch, { encounter, concert })
      const restored = joinStoryFiles(splitStoryFiles(draft))
      const rules = goldfinchRules(restored.scenes.goldfinch)
      const graph = storyGraph(restored)
      const predecessor = (id) => graph.edges.find((edge) => edge.to === id && ['requires', 'unlocks'].includes(edge.kind))
      const song = emptySong()
      const now = 15
      for (const id of ['goldfinch:find', 'goldfinch:pickup']) {
        assert.equal(rules.ready(id, song, now), encounter === 'explore')
        assert.equal(predecessor(id)?.from, encounter === 'ines' ? 'goldfinch:lead' : undefined)
      }
      song.told = 0
      assert.equal(rules.ready('goldfinch:find', song, now), true)
      assert.equal(rules.ready('goldfinch:pull', song, now), false)
      song.found = { id: 1, name: 'Leo' }
      assert.equal(rules.ready('goldfinch:pull', song, now), true)
      assert.equal(predecessor('goldfinch:pull').from, 'goldfinch:find')
      assert.equal(rules.ready('ines-goldfinch', song, now), false)
      song.free = now
      assert.equal(rules.ready('ines-goldfinch', song, now), true)
      assert.equal(predecessor('ines-goldfinch').from, 'goldfinch:pull')
      assert.equal(rules.ready('goldfinch:duet', song, nextDawn(now)), false)
      song.home = now
      assert.equal(predecessor('goldfinch:duet').label, concert === 'next-dawn' ? 'Next dawn' : 'On report')
      assert.equal(rules.ready('goldfinch:duet', song, now), concert === 'on-report')
      assert.equal(rules.ready('goldfinch:duet', song, nextDawn(now)), true)
    }
  }
})

test('dialogue-only files and exports keep their original trigger defaults, invalid modes fail closed', () => {
  const draft = storyDraft()
  const files = splitStoryFiles(draft)
  const name = 'goldfinch.json'
  const raw = JSON.parse(files[name])
  for (const key of ['encounter', 'concert']) {
    delete raw[key]
    delete draft.scenes.goldfinch[key]
  }
  files[name] = JSON.stringify(raw)
  for (const restored of [joinStoryFiles(files), parseStoryDraft(JSON.stringify(draft)).draft]) {
    assert.deepEqual(restored.scenes.goldfinch, { ...raw.lines, encounter: 'ines', concert: 'next-dawn' })
  }
  for (const patch of [{ encounter: 'visit' }, { concert: 'free' }, { encounter: 'ines' }]) {
    assert.throws(() => joinStoryFiles({ ...files, [name]: JSON.stringify({ ...raw, ...patch }) }))
    assert.ok(validateStoryDraft({ ...draft, scenes: { goldfinch: { ...raw.lines, ...patch } } }).length)
  }
})
