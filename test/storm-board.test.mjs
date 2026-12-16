import test from 'node:test'
import assert from 'node:assert/strict'
import { stormBoard } from '../src/simulation/storm-board.ts'
import { groundHeight, tidePool, waterLevel } from '../src/terrain.ts'
import { daySeconds, weatherAt } from '../src/weather.ts'
import { distance } from '../src/world.ts'

test('the first crossing starts offshore, washes in during rain and stays through breakfast', () => {
  const dry = stormBoard(60)
  assert.equal(dry.landed, 0)
  assert.ok(groundHeight(dry) < waterLevel)
  assert.ok(weatherAt(135).rain > 0)
  const drifting = stormBoard(135)
  assert.ok(drifting.landed > 0 && drifting.landed < 1)
  const beach = stormBoard(182)
  assert.equal(beach.landed, 1)
  assert.ok(groundHeight(beach) > waterLevel)
  assert.ok(distance(beach, tidePool) > 3.2)
  assert.equal(stormBoard(daySeconds).landed, 1)
  assert.deepEqual(stormBoard(182), beach)
})

test('the ebb clears before the next shower and the same timber can return after a dry day', () => {
  let prev = stormBoard(0)
  for (let seconds = 1; seconds <= 4 * daySeconds; seconds++) {
    const next = stormBoard(seconds)
    assert.ok(distance(prev, next) < 0.11)
    assert.ok(next.landed >= 0 && next.landed <= 1)
    if (next.landed === 1) assert.ok(groundHeight(next) > waterLevel)
    prev = next
  }
  assert.equal(stormBoard(600).landed, 0)
  assert.equal(stormBoard(700).landed, 1)
  assert.equal(stormBoard(1200).landed, 0)
  assert.equal(stormBoard(1750).landed, 1)
})
