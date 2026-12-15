import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setHallTime } from '../src/hall-clock.ts'
import { coastalDetails } from '../src/assets/geometry/coastal-architecture.ts'
import { nextDawn, thisEvening, weatherAt } from '../src/weather.ts'

test('Hall and Post hands point clockwise from the pavement and jump straight to the same evening and dawn as the HUD', () => {
  const shape = () => ({ position: {}, rotation: {} })
  const hour = shape()
  const minute = shape()
  const { clock } = coastalDetails
  function bearing(hand, length) {
    const { x, y } = hand.position
    assert.ok(Math.abs(Math.hypot(x, y) - length / 2) < 1e-8)
    assert.ok(Math.abs(x + Math.sin(hand.rotation.z) * length / 2) < 1e-8)
    assert.ok(Math.abs(y - Math.cos(hand.rotation.z) * length / 2) < 1e-8)
    return Math.round((360 + Math.atan2(x, y) * 180 / Math.PI) * 10) % 3600 / 10
  }
  for (const [time, short, long] of [
    [3.25, 97.5, 90],
    [10 + 20 / 60, 310, 120],
    [23.75, 352.5, 270],
    [weatherAt(thisEvening(120)).hour, 163.5, 162],
    [weatherAt(nextDawn(310)).hour, 180, 0],
  ]) {
    setHallTime(time, hour, minute)
    assert.equal(bearing(hour, clock.hour), short)
    assert.equal(bearing(minute, clock.minute), long)
  }
})
