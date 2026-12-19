import assert from 'node:assert/strict'
import test from 'node:test'
import { bendMarker, bundleWaiting, westBends } from '../src/west-walk.ts'
import { westInteractions } from '../src/interactions/west.ts'

const marks = (west) => westBends.map(({ spots }, i) => spots.map((_, k) => bendMarker(west, i, k)))
const bare = [[undefined, undefined], [undefined, undefined]]

test('the approach leads to a waiting bundle, then only usable loops and tied sails remain', () => {
  assert.equal(bundleWaiting(undefined), false)
  assert.deepEqual(marks(undefined), bare)
  const west = { clearedAt: 0, strips: [null, null], revision: 0 }
  assert.equal(bundleWaiting(west), true)
  assert.deepEqual(marks(west), bare)
  west.kit = true
  assert.equal(bundleWaiting(west), false)
  assert.deepEqual(marks(west), [['loop', 'loop'], [undefined, undefined]])
  west.strips[0] = 1
  assert.deepEqual(marks(west), [['loop', 'sail'], ['loop', 'loop']])
  west.strips[1] = 1
  west.markedAt = 0
  assert.deepEqual(marks(west), [[undefined, 'sail'], [undefined, 'sail']])
})

test('there is no tie or wave hotspot after either ending', () => {
  for (const outcome of ['crew', 'patrol']) {
    const west = { clearedAt: 0, strips: [1, 0], markedAt: 0, kit: true, revision: 4, outcome }
    const state = { mission: 'complete', players: [], items: [], farmWork: {}, events: {}, islandTime: 0, weather: { hour: 20 }, greenLife: { west } }
    assert.deepEqual(marks(west), bare)
    for (const spot of westBends.flatMap((bend) => bend.spots)) {
      const player = { ...spot, id: 0, grounded: true, connected: true }
      assert.deepEqual(westInteractions(state, player), [])
    }
  }
})
