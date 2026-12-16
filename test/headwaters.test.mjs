import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validGreenLife } from '../server/green-life.ts'
import { headwaters } from '../src/assets/geometry/headwaters.ts'
import { firstGreen, greenInteractions, succession } from '../src/green-life.ts'
import { defaultInteraction } from '../src/interaction-options.ts'
import { walkingHeight } from '../src/terrain.ts'
import { daySeconds } from '../src/weather.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const use = (client, action, subject = 0) => client.request('interact', { choice: { action, subject } })
const stand = (id, p) => player(id, p, { y: walkingHeight(p) })

function crew(t, saved) {
  const h = setup(t, { saved, players: [stand(0, headwaters.start), stand(1, headwaters.partner)] })
  return { h, a: h.join(tokens[0]), b: h.join(tokens[1]) }
}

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
