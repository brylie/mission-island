import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validGreenLife } from '../server/green-life.ts'
import { renderJob } from '../src/audio/recipes.ts'
import { fittingCue } from '../src/audio/garden-recipes.ts'
import { gardenSounds } from '../src/audio/garden.ts'
import { headwaters } from '../src/assets/geometry/headwaters.ts'
import { firstGreen, greenInteractions, succession } from '../src/green-life.ts'
import { defaultInteraction } from '../src/interaction-options.ts'
import { walkingHeight } from '../src/terrain.ts'
import { calendarRate, daySeconds } from '../src/weather.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const use = (client, action, subject = 0) => client.request('interact', { choice: { action, subject } })
const stand = (id, p) => player(id, p, { y: walkingHeight(p) })

function crew(t, saved) {
  const h = setup(t, { saved, players: [stand(0, headwaters.start), stand(1, headwaters.partner)] })
  return { h, a: h.join(tokens[0]), b: h.join(tokens[1]) }
}

test('Workbench and game share bounded nearby sounds with related variations', () => {
  for (const kind of ['litter', 'brush', 'bough']) {
    const heard = fittingCue(kind, 0, 0)
    const voice = renderJob(heard.job)
    assert.ok(voice.every((sample) => Number.isFinite(sample) && Math.abs(sample) <= 1))
    assert.ok(voice.some((sample) => Math.abs(sample) > 0.1))
    assert.ok(heard.gain > fittingCue(kind, 0, 5).gain)
    assert.equal(fittingCue(kind, 0, 20).gain, 0)
    assert.deepEqual(fittingCue(kind, 3, 0), heard)
    assert.notDeepEqual(renderJob(fittingCue(kind, 1, 0).job), voice)
  }
})

test('both walkers hear the lift, roll and landing once at their own sources', () => {
  for (const dayMinutes of [8, 60]) for (const ear of [headwaters.start, headwaters.partner]) {
    const heard = []
    let audio = 'running'
    const hear = gardenSounds({
      state: () => audio,
      play: (cue, { position }) => heard.push([cue.job.traits.kind, position.x, position.z]),
    })
    const step = (age, verge, at = ear) => {
      const islandTime = 20 + age * calendarRate(dayMinutes)
      hear(at, { players: [], greenLife: { verge }, islandTime, dayMinutes })
    }
    const done = { grate: 0, branch: 0 }
    step(-0.2)
    step(0, done)
    for (const age of [0.2, 0.6, 1, 1.3]) step(age, done)
    assert.equal(heard.length, 2)
    step(1.4, done)
    step(1.5, done)
    const source = (kind, p) => [kind, p.x, p.z]
    assert.deepEqual(heard, [source('litter', headwaters.grate), source('brush', headwaters.branch), source('bough', headwaters.pile)])
    heard.length = 0
    // Starting from a finished bend, seeking, listening from the
    // village or turning on sound later never plays the old work.
    step(-1)
    step(0, done)
    step(0.1)
    step(0.2, done, { x: 0, z: 0 })
    step(0.3)
    audio = 'suspended'
    step(0.4, done)
    audio = 'running'
    for (const age of [0.6, 1, 1.4, 1.8, 2]) step(age, done)
    assert.deepEqual(heard, [])
  }
})

test('the roll and landing each use the listener position at that instant', () => {
  const bank = { x: headwaters.pile.x - 10, z: headwaters.pile.z }
  const away = { ...bank, x: bank.x - 5 }
  function listen(start, end) {
    const heard = []
    const hear = gardenSounds({ state: () => 'running', play: (cue) => heard.push(cue.job.traits.kind) })
    const dayMinutes = 60
    hear(start, { players: [], islandTime: 20, dayMinutes })
    for (const age of [0.1, 0.6, 1, 1.5, 1.6]) {
      const islandTime = 20 + age * calendarRate(dayMinutes)
      hear(age < 1.5 ? start : end, { players: [], islandTime, dayMinutes, greenLife: { verge: { branch: 0 } } })
    }
    return heard
  }
  assert.deepEqual(listen(bank, bank), ['bough'])
  assert.deepEqual(listen(away, bank), ['bough'])
  assert.deepEqual(listen(headwaters.branch, away), ['brush'])
})

test('two walkers can clear the bend at once, leaving a single shared change and no job', (t) => {
  const { h, a, b } = crew(t)
  assert.equal(defaultInteraction(a.state, a.player).action, 'roll-bough')
  assert.equal(defaultInteraction(b.state, b.player).action, 'clear-grate')
  const before = a.state.jobs.active
  use(a, 'clear-grate')
  use(b, 'roll-bough')
  h.advance()
  assert.equal(a.state.greenLife.verge, undefined, 'cannot act at the other end')
  use(a, 'roll-bough')
  use(a, 'roll-bough')
  use(b, 'clear-grate')
  use(b, 'clear-grate')
  h.advance()
  for (const friend of [a, b]) {
    assert.deepEqual(friend.state.greenLife.verge, { branch: 0, grate: 0 })
    assert.deepEqual(friend.state.jobs.active, before)
    assert.equal(friend.messages.filter((m) => m.type === 'green-news' && m.text.includes('cement')).length, 1)
    assert.equal(defaultInteraction(friend.state, friend.player), undefined)
  }
  const save = h.game.snapshotForSave()
  assert.ok(validGreenLife(save.world.greenLife, save.islandTime))
  const { a: again } = crew(t, save)
  assert.deepEqual(again.state.greenLife.verge, { branch: 0, grate: 0 })
  assert.equal(defaultInteraction(again.state, again.player), undefined)
})

test('a solo visit can resume after the first piece, and only the next cloudburst renews it', (t) => {
  const { h, b } = crew(t)
  b.request('interact')
  h.advance()
  assert.deepEqual(b.state.greenLife.verge, { grate: 0 })
  assert.ok(b.messages.some((m) => m.type === 'green-news' && m.text.includes('wheel tracks')))
  const save = h.game.snapshotForSave()
  const { player: traveller } = save.crew.find(({ player }) => player.id === 1)
  Object.assign(traveller, headwaters.start, { y: walkingHeight(headwaters.start) })
  save.crew = save.crew.filter(({ player }) => player.id === 1)
  const solo = setup(t, { saved: save })
  const walker = solo.join(tokens[1])
  walker.request('interact')
  solo.advance()
  assert.deepEqual(walker.state.greenLife.verge, { branch: 0, grate: 0 })
  const later = solo.game.snapshotForSave()
  later.islandTime = daySeconds * 8
  const next = setup(t, { saved: later })
  const visitor = next.join(tokens[1])
  const action = defaultInteraction(visitor.state, visitor.player)
  assert.equal(action.action, 'roll-bough')
  assert.equal(action.subject, succession(later.islandTime).epoch)
  use(visitor, 'roll-bough', 0)
  next.advance()
  assert.equal(visitor.state.greenLife.verge.branch, 0)
  visitor.request('interact')
  next.advance()
  assert.equal(visitor.state.greenLife.verge.branch, 1)
  assert.equal(greenInteractions(visitor.state, { ...visitor.player, swimming: true }).length, 0)
})

test('older saves may omit the verge, but future or malformed storm numbers are rejected', () => {
  const life = firstGreen()
  assert.ok(validGreenLife(life, 0))
  for (const verge of [42, null, [], { branch: -1 }, { grate: 1 }, { grate: NaN }, { branch: 0.3 }, { grate: '0' }])
    assert.equal(validGreenLife({ ...life, verge }, 0), false)
})
