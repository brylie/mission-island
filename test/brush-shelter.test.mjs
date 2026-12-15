import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setup, player, tokens } from './support/game-harness.mjs'
import { islandSaveFile } from '../server/save.ts'
import { actionHint } from '../src/actions.ts'
import { gardenSounds } from '../src/audio/garden.ts'
import { rememberFire } from '../src/fire-ground.ts'
import { cups, movingBrush, eventsBusy, folded, nook, stump, brushChoice } from '../src/simulation/brush-shelter.ts'
import { firstWings } from '../src/simulation/first-wings.ts'
import { calendarRate, daySeconds } from '../src/weather.ts'
import { springWood, fallenFork } from '../src/assets/trees/spring-wood.ts'
import { starterFireSites } from '../src/worlds/starter/layout/fire-sites.ts'
import { groundHeight } from '../src/terrain.ts'

const site = 'pinewoods-glade'
const west = { x: -30.5, z: 24.82 }
const east = { x: -30.5, z: 28.18 }
const initial = daySeconds + 48
const record = (id, site, endedAt) => ({ id, site, endedAt, size: 'spot', outcome: 'rained-out' })
const pick = (a, side) => a.request('interact', { choice: { action: 'draw-brush', subject: 2 + side } })
function atGlade(save) {
  save.islandTime = initial
  save.dayMinutes = 60
  const { events } = save.world
  events.lastFire = record(1, site, 58)
  events.firesOut = 1
}

test('partners approach opposite buds and take turns without duplicating an old event on restart', (t) => {
  const h = setup(t, { players: [player(0, west), player(1, east)], arrange: atGlade })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  assert.match(actionHint(a.state, a.player)[1], /rose bells/)
  assert.match(actionHint(b.state, b.player)[1], /gold cups/)
  pick(a, 0)
  h.advance()
  assert.equal(a.state.events.lastFire.refuge, undefined)
  pick(b, 0)
  pick(a, 1)
  h.advance()
  const first = b.state.events.lastFire.refuge
  assert.equal(first.by, 1)
  assert.deepEqual(first, a.state.events.lastFire.refuge)
  assert.equal(first.side, 0)
  h.advance(72)
  pick(a, 1)
  h.advance()
  const second = b.state.events.lastFire.refuge
  assert.equal(second.side, 1)
  assert.equal(second.by, 0)
  assert.equal(second.moved, true)
  const folder = mkdtempSync(join(tmpdir(), 'juniper-soil-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const file = islandSaveFile(folder, 5194)
  const save = h.game.snapshotForSave()
  rememberFire(save.world.events, record(2, 'farm-hedge', save.islandTime))
  save.world.events.firesOut = 2
  save.islandTime = daySeconds * 2 + 20
  file.write(save)
  const restored = file.load()
  assert.ok(restored)
  const back = setup(t, { saved: restored })
  const alone = back.join(tokens[0])
  const prior = stump(alone.state.events, site)
  assert.deepEqual(prior.refuge, second)
  assert.equal(cups(prior, alone.state.islandTime, 1).bank, true)
  assert.equal(cups(prior, alone.state.islandTime, 0).flowers, false)
  const late = back.join(tokens[1])
  assert.deepEqual(stump(late.state.events, site), prior)
  rememberFire(restored.world.events, record(3, site, restored.islandTime))
  assert.equal(stump(restored.world.events, site).refuge, undefined)
  assert.equal(brushChoice(restored.world.events, restored.islandTime, west), undefined)
})

test('the loose end lifts and lands once on all clocks, even when the branch belongs to an earlier clearing', () => {
  for (const dayMinutes of [8, 15, 60]) {
    const start = record(1, site, 58)
    const refuge = { at: initial, side: 1, by: 1 }
    const selected = { ...start, refuge }
    const ear = { ...west, y: groundHeight(west) }
    const calls = []
    const listen = gardenSounds({ play: (cue, source) => calls.push([cue.job.traits.kind, source.position]) })
    const step = (age) => {
      const now = initial + age * calendarRate(dayMinutes)
      const events = { lastFire: record(2, 'farm-hedge', initial - 1), earlier: [age < 0 ? start : selected] }
      listen(ear, { islandTime: now, dayMinutes, players: [], events })
      return movingBrush(events, now, 1, dayMinutes)?.amount ?? 0
    }
    assert.equal(step(-0.2), 0)
    step(0.1)
    step(0.4)
    assert.ok(step(0.6) > 0.99)
    step(0.9)
    assert.ok(step(1.3) < 0.001)
    step(1.6)
    assert.deepEqual(calls.map(([family]) => family), ['brush', 'wood'])
    assert.equal(calls[0][1].x, nook(site, 1).x)
    assert.equal(folded(refuge, initial + daySeconds, dayMinutes), 1)
    const prior = fallenFork(selected, initial, dayMinutes)
    const halfway = fallenFork(selected, initial + 0.6 * calendarRate(dayMinutes), dayMinutes)
    const after = fallenFork(selected, initial + daySeconds, dayMinutes)
    const top = (m) => Math.max(...m.positions.filter((_, n) => n % 3 === 1))
    assert.ok(top(halfway) > top(after))
    assert.notDeepEqual(prior.positions, after.positions)
    assert.equal(prior.indices.length, after.indices.length)
  }
})

test('wild shoots return without a crew. Sunny open flowers support a butterfly that responds to either walker', () => {
  for (const { id } of starterFireSites) {
    const event = record(1, id, 11)
    assert.equal(springWood(id, daySeconds, event).nectar.length, 0)
    const { nectar, wood, leaves } = springWood(id, daySeconds * 3, event)
    assert.equal(nectar.length, 2)
    for (const shape of [wood, leaves]) {
      assert.ok(shape.positions.every(Number.isFinite))
      assert.ok(shape.normals.every(Number.isFinite))
      assert.ok(shape.indices.every((i) => i >= 0 && i < shape.positions.length / 3))
    }
    const noon = { hour: 12, rain: 0 }
    const settled = firstWings(nectar, [], noon, 0)
    assert.equal(settled.activity, 'feeding')
    assert.equal(settled.x, nectar[0][0])
    assert.equal(settled.z, nectar[0][2])
    assert.equal(firstWings(nectar, [], { ...noon, rain: 1 }, 0), undefined)
    assert.equal(firstWings(nectar, [], { ...noon, hour: 3 }, 0), undefined)
    assert.equal(firstWings(nectar, [], noon, 7).activity, 'fluttering')
    const away = { x: 100, z: 100 }
    const flight = firstWings(nectar, [away, settled], noon, 0)
    assert.equal(flight.activity, 'fleeing')
    assert.deepEqual(flight, firstWings(nectar, [settled, away], noon, 0))
    assert.ok(flight.y > settled.y)
  }
})

test('moving the shelter leaves the dawn visitor in place across more choices and a restart', (t) => {
  const h = setup(t, {
    players: [player(0, west), player(1, east)],
    arrange(save) {
      atGlade(save)
      save.world.events.lastFire.refuge = { at: initial, side: 1, by: 0 }
      save.islandTime = daySeconds * 2 + 20
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  const head = ({ state: s }) => springWood(site, s.islandTime, s.events.lastFire).nectar
  const original = head(a)
  assert.equal(original.length, 1)
  assert.match(actionHint(b.state, b.player)[1], /Move shelter to the gold cups/)
  for (const [actor, side] of [[b, 0], [a, 1], [b, 0]]) {
    pick(actor, side)
    h.advance(72)
    assert.equal(a.state.events.lastFire.refuge.side, side)
    assert.deepEqual(head(a), original)
    assert.deepEqual(head(b), original)
  }
  const save = h.game.snapshotForSave()
  const restored = setup(t, { saved: save }).join(tokens[1])
  assert.deepEqual(head(restored), original)
  const record = restored.state.events.lastFire
  assert.ok(cups(record, daySeconds * 3, 0).bank)
  assert.equal(cups(record, daySeconds * 3, 1).bank, false)
  assert.equal(eventsBusy({ lastFire: record, fire: { site } }, site), true)
  assert.equal(eventsBusy({ lastFire: record, fire: { site: 'farm-hedge' } }, site), false)
})
