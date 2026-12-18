import assert from 'node:assert/strict'
import { test } from 'node:test'
import { actionHint, interactRequest } from '../src/actions.ts'
import { signals } from '../src/assets/geometry/west-signals.ts'
import { shelterVisit } from '../src/west-arrival.ts'
import { followWest } from '../src/west-guide.ts'
import { westKit, westShelter } from '../src/west-walk.ts'
import { setup, tokens } from './support/game-harness.mjs'

test('both walkers can stay with Jo and open the print locally after the last steps', (t) => {
  const h = setup(t, { playtest: { checkpoint: 'west-finish', seats: 2, revision: 1 } })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  const visit = shelterVisit()
  assert.equal(visit(a.state), 0)
  h.hold(a, 34, { x: -1 })
  h.advance(100)
  assert.equal(visit(a.state), 1)
  assert.equal(shelterVisit()(a.state), 0, 'loading a finished walk cannot replay the arrival')
  for (const { state, player } of [a, b]) {
    assert.deepEqual(actionHint(state, player), ['E', 'See Jo’s print'])
    assert.equal(interactRequest(state, player), 'open-west-print')
    const { card, target } = followWest(state, player)
    assert.equal(target, undefined)
    assert.equal(card.title, 'Walk complete')
    assert.match(card.instruction, /keep exploring/)
    assert.equal(visit(state), 1)
  }
  const away = { ...a.player, ...westKit }
  assert.notEqual(interactRequest(a.state, away), 'open-west-print')
  const near = { ...b.player, ...westShelter }
  const check = (partner) => visit({ ...a.state, players: [away, partner] })
  assert.equal(check(near), 1)
  assert.equal(check({ ...near, x: near.x + signals.tagRange + signals.departureM / 2 }), 0.5)
  assert.equal(check({ ...near, connected: false }), 0)
  assert.equal(check(near), 0, 'returning to the shelter does not summon Jo again')
})

test('handover and stopping practice cannot stage an arrival', () => {
  const players = [{ ...westShelter, connected: true }]
  const visit = shelterVisit()
  const show = (west) => visit({ players, greenLife: { west } })
  const outing = { guiding: true }
  assert.equal(show({ revision: 1, outing }), 0)
  assert.equal(show({ revision: 2, outcome: 'patrol' }), 0)
  assert.equal(show({ revision: 3, outing }), 0)
  const walked = { outcome: 'patrol', print: 1, arrivedRevision: 4 }
  assert.equal(show({ ...walked, revision: 4 }), 1)
  assert.equal(show({ ...walked, revision: 5, outing }), 0)
  assert.equal(show({ ...walked, revision: 6 }), 0)
})
