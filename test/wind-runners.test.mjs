import assert from 'node:assert/strict'
import test from 'node:test'
import { readJournal } from '../server/journal-save.ts'
import { windBirds as g } from '../src/assets/geometry/wind-birds.ts'
import { atWalk, walkIds } from '../src/curiosity-sites.ts'
import { defaultInteraction, interactions } from '../src/interaction-options.ts'
import { emptyJournal } from '../src/journal/journal.ts'
import { residentAt } from '../src/residents/schedule.ts'
import { walkingHeight } from '../src/terrain.ts'
import { calendarRate, summerDay } from '../src/weather.ts'
import { bothTurning, readyToTurn, sunriseShow, windRunner } from '../src/wind-runners.ts'
import { previewRunnerLabel, previewRunners } from '../src/workbench/wind-runner-preview.ts'
import { starterResidents } from '../src/worlds/starter/residents.ts'
import { heardLines, memories, returnHint, sharedReply, walksOf, wantsWalkReply } from '../src/worlds/starter/walk-stories.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const bram = starterResidents.findIndex((r) => r.id === 'bram')
const book = () => ({ heard: [], visited: ['birds'], ribbons: [] })
const wheel = (by, freeAt = 0) => ({ by, freeAt, spinAt: freeAt })
const hand = (i) => atWalk('birds', [g.hands[i].x, -1.08])
const use = (socket, action, subject) => socket.request('interact', { choice: { action, subject } })
const turn = (socket, side) => use(socket, 'turn-wheel', side)
const page = (socket) => socket.state.journal.walks
const options = (socket) => interactions(socket.state, socket.player).filter(({ action }) => action === 'turn-wheel')
const ready = (socket) => defaultInteraction(socket.state, socket.player)

function crew(t, positions, notes) {
  const h = setup(t, {
    players: positions.map((at, i) => player(i, at, { y: walkingHeight(at) })),
    arrange(save) {
      save.islandTime = 80
      save.dayMinutes = summerDay
      if (notes) save.world.journal = { ...emptyJournal(), walks: notes }
    },
  })
  return { ...h, a: h.join(tokens[0]), b: h.join(tokens[1]) }
}

test('two visitors can untangle opposite wheels together and come back to their own handiwork', (t) => {
  const { a, b, advance, game } = crew(t, [hand(0), hand(1)])
  assert.equal(ready(a).action, 'visit-walk')
  turn(a, 0)
  advance()
  assert.equal(page(a), undefined)
  use(b, 'visit-walk', walkIds.indexOf('birds'))
  advance()
  assert.deepEqual(options(a).map((o) => o.subject), [0])
  assert.deepEqual(options(b).map((o) => o.subject), [1])
  turn(a, 1)
  turn(b, 0)
  turn(b, 42)
  advance()
  assert.equal(page(a).wheels, undefined)
  turn(a, 0)
  turn(b, 1)
  advance()
  assert.deepEqual(page(a), page(b))
  const pair = page(a).wheels
  assert.deepEqual(pair.map((p) => p.by), [a.player.id, b.player.id])
  assert.equal(bothTurning(page(b)), true)
  assert.ok(!page(b).windStory)
  assert.match(returnHint('birds', page(b)), /Bram/)
  turn(a, 0)
  advance(90)
  assert.equal(options(a).length, 0)
  assert.deepEqual(page(b).wheels, pair)
  advance(24)
  assert.equal(ready(a).label, 'Spin the big wheel')
  turn(a, 0)
  advance()
  const spun = page(b).wheels
  assert.ok(spun[0].spinAt > pair[0].spinAt)
  assert.equal(spun[0].by, pair[0].by)
  assert.equal(spun[0].freeAt, pair[0].freeAt)
  assert.deepEqual(spun[1], pair[1])
  const loaded = setup(t, { saved: game.snapshotForSave() })
  const guest = loaded.join(tokens[1])
  assert.deepEqual(page(guest).wheels, spun)
})

test('the first hand on one axle wins a tie while the other can work the other end or leave it for later', (t) => {
  const centre = atWalk('birds', [0, -0.85])
  const { a, b, advance } = crew(t, [hand(0), centre], book())
  assert.deepEqual(options(b).map((o) => o.label).sort(), ['Untangle the big wheel', 'Untangle the little wheel'])
  turn(a, 0)
  turn(b, 0)
  advance()
  assert.equal(page(b).wheels[0].by, a.player.id)
  assert.equal(page(b).wheels[1], null)
  assert.match(returnHint('birds', page(a)), /other end/)
  assert.equal(ready(b).subject, 1)
  b.request('interact')
  advance()
  assert.equal(page(a).wheels[1].by, b.player.id)
  assert.match(returnHint('birds', page(b)), /either end/)
})

test('one visitor can do both, and Bram remembers the race when the other returns to talk', (t) => {
  const p = residentAt(starterResidents[bram].schedule, { islandTime: 80, gateRepair: { stage: 'sagging' } })
  const { a, b, advance } = crew(t, [{ x: p.x + 0.5, z: p.z + 0.5 }, atWalk('birds', [0, -0.93])])
  assert.equal(walksOf('bram').includes('birds'), false)
  assert.equal(walksOf('bram', { ...book(), visited: ['camp'] }).includes('birds'), true)
  b.request('interact')
  advance()
  use(a, 'talk', bram)
  advance()
  use(a, 'ask-walk', bram)
  advance()
  assert.equal(sharedReply('birds', page(b)), memories.birds.reply)
  turn(a, 0)
  advance()
  assert.equal(page(b).wheels, undefined)
  turn(b, 1)
  advance()
  turn(b, 0)
  advance()
  assert.deepEqual(page(a).wheels.map((i) => i.by), [b.player.id, b.player.id])
  assert.equal(sharedReply('birds', page(a)), memories.birds.reply)
  use(a, 'ask-walk', bram)
  advance()
  assert.equal(page(b).windStory, true)
  assert.match(sharedReply('birds', page(b)), /My daughter .*same boat/)
  assert.ok(readJournal(b.state.journal, b.state.islandTime))
})

test('reading Bram’s first two clues stays possible when a companion uncovers a third', () => {
  for (const discovery of ['camp', 'birds']) {
    const notes = { ...book(), heard: ['landing', 'camp'], visited: [] }
    const first = heardLines(walksOf('bram', notes), notes)
    assert.equal(first.length, 2)
    assert.equal(wantsWalkReply(walksOf('bram', notes), notes), false)
    notes.visited.push(discovery)
    const keys = walksOf('bram', notes)
    assert.deepEqual(heardLines(keys, notes), first)
    assert.equal(wantsWalkReply(keys, notes), true)
    assert.ok(!notes.heard.includes('birds'))
    notes.heard.push('birds')
    assert.ok(heardLines(keys, notes).at(-1).includes(memories.birds.clue))
  }
})

test('save validation preserves old walks and partial repairs but rejects invented claims', () => {
  const load = (fields) => readJournal({ ...emptyJournal(), walks: { ...book(), ...fields } }, 80)
  assert.ok(load({ visited: ['landing'] }))
  assert.ok(load({ wheels: [null, wheel(0)] }))
  const wheels = [wheel(0), wheel(1)]
  const story = { heard: ['birds'], replies: ['birds'], wheels, windStory: true }
  assert.ok(load(story))
  for (const fields of [
    { visited: [], wheels },
    { wheels: [] },
    { wheels: [null, null] },
    { wheels: [wheel(25), null] },
    { wheels: [wheel(0, 81), null] },
    { wheels: [{ ...wheel(0, 6), spinAt: 4 }, null] },
    { wheels: [{ ...wheel(1), other: true }, null] },
    { windStory: true },
    { windStory: true, wheels },
    { ...story, wheels: [wheel(0), null] },
  ]) assert.equal(load(fields), undefined)
})

test('the Workbench uses the same delayed reveal, clock and continuous wheel motion as a summer day', () => {
  for (const [s, n] of [[0, 0], [1.99, 0], [2, 1], [6, 2], [12, 2], [0, 0]]) {
    assert.equal(previewRunners(s).wheels.filter(Boolean).length, n)
    assert.ok(previewRunnerLabel(s).length)
  }
  const both = previewRunners(6).wheels
  assert.equal(sunriseShow(both, 6, 1), 0)
  assert.ok(sunriseShow(both, 7, 1) > 0 && sunriseShow(both, 7, 1) < 1)
  assert.equal(sunriseShow(both, 8, 1), 1)
  assert.equal(sunriseShow(previewRunners(3).wheels, 9, 1), 0)
  for (const rate of [1, calendarRate(summerDay)]) {
    const held = wheel(0, 2 * rate)
    assert.equal(readyToTurn(held, (2 + g.settle - 0.1) * rate, rate), false)
    assert.equal(readyToTurn(held, 9 * rate, rate), true)
    assert.equal(windRunner(0, null, 2, rate).angle, 0)
    const second = { ...held, spinAt: 9 * rate }
    for (const i of [0, 1]) {
      const first = windRunner(i, held, 9, rate)
      const next = windRunner(i, second, 9, rate)
      assert.ok(Math.abs(Math.cos(first.angle) - Math.cos(next.angle)) < 1e-10)
      assert.ok(Math.abs(first.tilt - next.tilt) < 1e-10)
      assert.equal(first.energy, 0)
      assert.equal(next.energy, 1)
    }
  }
})
