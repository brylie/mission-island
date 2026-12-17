import assert from 'node:assert/strict'
import test from 'node:test'
import { player, setup, tokens } from './support/game-harness.mjs'
import { goldfinch as g } from '../src/assets/geometry/goldfinch.ts'
import { interactions } from '../src/interaction-options.ts'
import { interactionChoice } from '../src/interactions/definition.ts'
import { tickSeconds } from '../src/simulation/host-clock.ts'
import { offset } from '../src/world.ts'
import { ines } from '../src/worlds/starter/residents/ines.ts'
import { emptySong, musicCaption, musicPhase, songFrame, songOptions } from '../src/goldfinch.ts'
import { joinStoryFiles, parseStoryDraft, splitStoryFiles, storyDraft, validateStoryDraft } from '../src/storylines/authoring.ts'
import { storyGraph } from '../src/storylines/graph.ts'
import { goldfinchLines, goldfinchRules, goldfinchStory } from '../src/storylines/scenes.ts'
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

test('a quick report leaves the rescue tune in the woods and both market handles ready', (t) => {
  const alternate = goldfinchRules({ ...goldfinchLines, concert: 'on-report' })
  t.mock.method(goldfinchStory, 'ready', alternate.ready)
  const handle = offset(g.hollow, g.offset + g.handles[0], 1.4)
  const run = setup(t, {
    players: [player(0, handle), player(1, ines.schedule.work)],
    arrange(save) { save.islandTime = 80 },
  })
  const walker = run.join(tokens[0]), reporter = run.join(tokens[1])
  function use(client, action) {
    const option = interactions(client.state, client.player).find((entry) => entry.action === action)
    assert.ok(option, action)
    client.request('interact', { choice: interactionChoice(option) })
  }
  use(reporter, 'talk')
  run.advance()
  use(walker, 'take-trace')
  const forward = { x: Math.sin(g.hollow.heading), z: Math.cos(g.hollow.heading) }
  for (let i = 0; i < 900 && walker.state.greenLife.song.free === undefined; i += 3) run.hold(walker, 3, forward)
  assert.ok(walker.state.greenLife.song.free)
  run.advance(Math.round(1 / tickSeconds))
  assert.ok(musicPhase(songFrame(reporter.state)).bass < g.call)
  use(reporter, 'talk')
  run.advance()
  const state = reporter.state
  const phase = musicPhase(songFrame(state))
  assert.ok(phase.atMarket)
  assert.equal(phase.bass, Infinity)
  assert.equal(phase.treble, Infinity)
  assert.equal(state.handcart.winding, undefined)
  for (const [part, x] of [-1, 1].entries()) {
    const visitor = { ...state.players[part], ...offset(g.market, x, 1.1) }
    assert.equal(musicCaption(state, visitor), undefined)
    const [option] = songOptions(state, visitor)
    assert.equal(option.action, 'turn-handle')
    assert.equal(option.subject, part)
  }
})
