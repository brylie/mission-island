import { Buffer } from 'node:buffer'
import assert from 'node:assert/strict'
import test from 'node:test'
import { boardJobs, jobs } from '../src/jobs.ts'
import { learnerVehicles, practiceRoute, practiceStops, practiceTourKey, savedPracticeTour } from '../src/learner-vehicles.ts'
import { joinStoryFiles, parseStoryDraft, splitStoryFiles, storyDraft, validateStoryDraft } from '../src/storylines/authoring.ts'
import { storyGraph } from '../src/storylines/graph.ts'
import { orderedStops, stopKey } from '../src/storylines/tours.ts'
import { storyFileBytes } from '../src/workbench-save-contract.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

function swapFirst(stops) {
  stops.splice(0, 2, stops[1], stops[0])
}

test('reordered tour files drive the game stop resolver and graph without moving a stop', () => {
  const draft = storyDraft()
  const original = splitStoryFiles(draft)
  swapFirst(draft.tours.rescue)
  swapFirst(draft.tours.farming)
  const files = splitStoryFiles(draft)
  assert.deepEqual(Object.keys(files).filter((key) => original[key] !== files[key]), ['rescue-tour.json', 'farming-tour.json'])
  const restored = joinStoryFiles(files)
  assert.deepEqual(restored, draft)
  const graph = storyGraph(restored)
  for (const [id, vehicle] of Object.entries(learnerVehicles)) {
    assert.equal(vehicle.stops, vehicle.stops)
    const stops = practiceStops(vehicle.career, restored.tours)
    assert.deepEqual(stops.map(({ name }) => stopKey(id, name)), draft.tours[vehicle.career])
    assert.deepEqual(stops[0], vehicle.stops[1])
    assert.deepEqual(stops[1], vehicle.stops[0])
    assert.equal(stops.at(-1).name, vehicle.stops.at(-1).name)
    let from = 'tour:' + id
    const intro = graph.nodes.find((node) => node.id === from)
    assert.ok(intro.editable)
    assert.equal(intro.conditions[0], practiceRoute(vehicle.career, stops))
    assert.ok(intro.conditions[0].includes(stops[0].name))
    for (const stop of stops) {
      const to = stopKey(id, stop.name)
      assert.ok(graph.edges.some((edge) => edge.from === from && edge.to === to && edge.kind === 'requires'))
      from = to
    }
  }
})

test('restoring a changed tour restarts only that vehicle and keeps personal XP', (t) => {
  const draft = storyDraft()
  swapFirst(draft.tours.rescue)
  const key = practiceStops('rescue', draft.tours).map(({ name }) => name).join(' / ')
  const old = { key, earned: [{ playerId: 0, xp: 20 }], qualified: [] }
  assert.notEqual(key, practiceTourKey('pickup'))
  assert.equal(savedPracticeTour('pickup', 2, old).index, 0)
  const { join } = setup(t, {
    players: [player(0, learnerVehicles.pickup.park, { drivingXp: { rescue: 120 } })],
    arrange(save) {
      save.world.practice = { pickup: 2, tractor: 1 }
      save.world.practiceTours.pickup = old
    },
  })
  const driver = join(tokens[0])
  assert.deepEqual(driver.state.practice, { pickup: 0, tractor: 1 })
  assert.deepEqual(driver.state.practiceTours.pickup, { key: practiceTourKey('pickup'), earned: [], qualified: [] })
  assert.deepEqual(driver.player.drivingXp, { rescue: 120 })
})

test('a road editor draft skips missing sites and cannot pay for an empty circuit', () => {
  const stops = learnerVehicles.pickup.stops
  const order = storyDraft().tours.rescue
  assert.deepEqual(orderedStops('pickup', stops.slice(1), order), stops.slice(1))
  assert.deepEqual(orderedStops('pickup', stops.slice(-1), order), [])
})

test('board copy and payment change together, keeping cargo and market objectives', () => {
  const draft = storyDraft()
  const row = draft.board[0]
  Object.assign(row, { title: 'The orchard run', coins: 43 })
  const restored = joinStoryFiles(splitStoryFiles(draft))
  const job = boardJobs(restored.board)[row.id]
  assert.deepEqual(job, { ...jobs[row.id], title: row.title, coins: row.coins })
  const node = storyGraph(restored).nodes.find(({ id }) => id === 'order:' + row.id)
  assert.equal(node.title, job.title)
  assert.equal(node.coins, job.coins)
  assert.ok(node.editable)
})

test('reject invalid stop permutations, moved bases, overlapping finish rings and unsafe text', () => {
  for (const edit of [
    (d) => d.tours.rescue.pop(),
    (d) => d.tours.farming.reverse(),
    (d) => { d.tours.rescue[0] = d.tours.rescue[1] },
    (d) => { d.tours.farming[0] = d.tours.rescue[0] },
    (d) => { d.tours.rescue.splice(-1, 0, d.tours.rescue.shift()) },
    (d) => { d.tours.extra = [] },
    (d) => { d.board[1].quantity = 8 },
    (d) => { d.board[1].title = ' '.repeat(5) },
    (d) => { d.board[0].coins = 100.5 },
    (d) => d.board.reverse(),
    (d) => { d.scenes.goldfinch.request = '“Quoted”' },
    (d) => { d.scenes.goldfinch.lead = 'Start\nagain' },
    (d) => { d.scenes.goldfinch.thanks = 'a'.repeat(161) },
    (d) => { d.scenes.goldfinch.speaker = 'Someone else' },
  ]) {
    const draft = storyDraft()
    edit(draft)
    assert.ok(validateStoryDraft(draft).length, String(edit))
    assert.throws(() => splitStoryFiles(draft))
  }
})

test('draft limit measures UTF-8 bytes and permits a full MiB', () => {
  const json = JSON.stringify(storyDraft())
  const padding = storyFileBytes - Buffer.byteLength(json)
  assert.deepEqual(parseStoryDraft(json + ' '.repeat(padding)).diagnostics, [])
  assert.equal(parseStoryDraft(json + ' '.repeat(padding + 1)).draft, undefined)
})
