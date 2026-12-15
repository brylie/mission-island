import assert from 'node:assert/strict'
import test from 'node:test'
import { firstLight, goldenHourLight, goldenHourPreset } from '../src/golden-hour.ts'

const warmth = ([r, , b]) => r - b

test('a high sun keeps the noon light, fill and haze unchanged', () => {
  const noon = goldenHourLight(0.97, 0)
  assert.deepEqual(noon.sun, goldenHourPreset.noonSun)
  assert.deepEqual(noon.fill, goldenHourPreset.noonFill)
  assert.equal(noon.fillScale, 1)
  assert.equal(noon.sunScale, 1)
  assert.equal(noon.hazeAmount, 0)
})

test('the sun warms and the fill cools as the sun nears the horizon', () => {
  const afternoon = goldenHourLight(0.3, 0)
  const golden = goldenHourLight(0.12, 0)
  const sunset = goldenHourLight(0.02, 0)
  assert.ok(warmth(golden.sun) > warmth(afternoon.sun))
  assert.ok(warmth(sunset.sun) > warmth(golden.sun))
  assert.ok(warmth(golden.fill) < warmth(afternoon.fill), 'the shadow fill leans blue')
  assert.ok(golden.sunScale > afternoon.sunScale)
  assert.ok(golden.fillScale < afternoon.fillScale)
})

test('night is left to the existing night lighting', () => {
  const night = goldenHourLight(-0.4, 0)
  assert.equal(night.amount, 0)
  assert.deepEqual(night.fill, goldenHourPreset.noonFill)
  assert.equal(night.hazeAmount, 0)
})

test('rain mutes golden hour back toward neutral light', () => {
  const clear = goldenHourLight(0.1, 0)
  const wet = goldenHourLight(0.1, 1)
  assert.equal(wet.amount, 0)
  assert.deepEqual(wet.sun, goldenHourPreset.noonSun)
  assert.ok(clear.amount > 0)
})

test('the first light catches the crew at six without lifting night, sunset or the midday sun', () => {
  const rim = (y, rain = 0) => firstLight({ x: -1, y }, rain)
  assert.equal(firstLight({ x: 1, y: 0 }, 0), 0)
  assert.equal(rim(-0.15), 0)
  assert.equal(rim(0.35), 0)
  assert.equal(rim(1), 0)
  assert.ok(rim(0) > 0.9 && rim(0) > rim(0, 1))
  assert.ok(rim(0.015) > rim(-0.06))
  assert.ok(rim(0.12) > rim(0.23))
  let previous = 0
  for (let i = -150; i < 360; i++) {
    const current = rim(i / 1000)
    assert.ok(current >= 0 && current <= 1)
    assert.ok(Math.abs(current - previous) < 0.02)
    previous = current
  }
})
