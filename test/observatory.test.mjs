import assert from 'node:assert/strict'
import test from 'node:test'
import { setup, tokens } from './support/game-harness.mjs'
import { fieldBook, fieldSample } from '../src/workbench/wildlife-preview.ts'
import { driftwoodShallows } from '../src/simulation/driftwood-school.ts'
import { juniperCenter } from '../src/juniper-habitat.ts'
import { distance } from '../src/world.ts'

test('reading local wildlife leaves both seats, saved progress and motion untouched', (t) => {
  const h = setup(t)
  assert.equal(h.game.observeWildlife(), null)
  const a = h.join(tokens[0])
  h.advance(12)
  const saved = h.game.snapshotForSave()
  const view = h.game.observeWildlife()
  assert.equal(view.walkers.length, 1)
  assert.deepEqual(Object.keys(view.walkers[0]), ['x', 'z'])
  assert.deepEqual(h.game.observeWildlife(), view)
  assert.deepEqual(h.game.snapshotForSave(), saved)
  const b = h.join(tokens[1])
  h.advance(12)
  const next = h.game.observeWildlife()
  assert.equal(next.walkers.length, 2)
  assert.ok(next.time > view.time)
  for (const socket of [a, b]) {
    const hare = socket.state.juniper.hares[0]
    const dot = next.tracks.find((p) => p.id === 'hare0')
    assert.equal(dot.x, hare.x + juniperCenter.x)
    assert.equal(dot.z, hare.z + juniperCenter.z)
    assert.deepEqual(next.tracks.find((p) => p.id === 'driftwood').fish, socket.state.driftwood.fish.map(({ x, z }) => ({ x, z })))
  }
})

test('seeded local samples replay, move and leave no tracking bridge across a gap', () => {
  const one = fieldSample(driftwoodShallows, 10, 0)
  const two = fieldSample(driftwoodShallows, 10, 0)
  const start = one(), book = fieldBook()
  let now
  for (let i = 0; i < 110; i++) {
    now = i ? one() : start
    assert.deepEqual(now, two())
    book.read(now)
  }
  const id = 'driftwood', line = book.lines.get(id)
  assert.ok(distance(line.first, line.animal) > 0)
  assert.ok(line.path.length < 110)
  book.read({ ...now, time: now.time + 1, tracks: [] })
  assert.equal(line.present, false)
  book.read({ ...now, time: now.time + 2 })
  assert.equal(book.lines.get(id).path.length, 1)
  book.read({ ...now, time: now.time + 19, tracks: [] })
  assert.equal(book.lines.size, 0)
})
