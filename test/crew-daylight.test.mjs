import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sunGlare, sunProtection } from '../src/assets/crew-daylight.ts'
import { facePose } from '../src/assets/crew-expression.ts'

const sun = { x: 0.8, y: 0.6, z: 0 }
const morning = { sun, intensity: 0.75, rain: 0 }
const east = { x: 1, y: 0, z: 0 }
const west = { x: -1, y: 0, z: 0 }

test('a sunward look narrows both lids smoothly, and turning away restores them', () => {
  const first = sunGlare(morning, east, 1, 0, 0.1)
  const second = sunGlare(morning, east, 1, first, 0.1)
  const away = sunGlare(morning, west, 1, second, 0.1)
  assert.ok(first > 0 && second > first && away < second && away > 0)
  assert.ok(Math.abs(second - sunGlare(morning, east, 1, 0, 0.2)) < 1e-8)
  assert.ok(sunGlare(morning, sun, 1, 0, 0.2) > second)
  assert.ok(sunGlare({ ...morning, intensity: 0.25 }, east, 1, 0, 0.2) < second)
  const pose = (glare, expression = 'auto') => facePose({ expression, time: 0, seed: 1, lids: 1, brow: 1, strain: 0, interest: 0, sunGlare: glare }, 0, 0, 0)
  assert.ok(pose(second).left < pose(away).left && pose(second).right < pose(away).right)
  assert.deepEqual(pose(second, 'smile'), pose(0, 'smile'))
})

test('night, rain and zero exposure clear even a previous bright squint', () => {
  assert.equal(sunGlare({ ...morning, sun: { ...sun, y: -0.6 } }, east, 1, 1, 0.1), 0)
  assert.equal(sunGlare({ ...morning, rain: 0.1 }, east, 1, 1, 0.1), 0)
  assert.equal(sunGlare(morning, east, 0, 1, 0.1), 0)
  assert.equal(sunGlare(morning, west, 1, 0, 0.1), 0)
})

test('only visible brims and worn tinted lenses attenuate sunlight', () => {
  const cap = { hat: 'blue' }
  const tint = { ...cap, glasses: 'square', lens: 'smoke' }
  assert.equal(sunProtection(cap, false), 1)
  assert.equal(sunProtection({ glasses: 'none', lens: 'smoke' }, false), 1)
  assert.equal(sunProtection({ glasses: 'wing', lens: 'clear' }, false), 1)
  assert.ok(sunProtection(cap, true) < 1)
  assert.ok(sunProtection(tint, true) < sunProtection(cap, true))
  assert.ok(sunProtection(tint, true) < sunProtection(tint, false))
})
