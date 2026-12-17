import test from 'node:test'
import assert from 'node:assert/strict'
import { appearancePartKeys, readAppearance } from '../src/crew-appearance.ts'
import { groupFor, mixedFace, mirrorDefaults, nextFeature } from '../src/wardrobe-face.ts'

test('mixing facial features keeps dyes, clothing, accessories and build intact', () => {
  const original = Object.freeze({
    uniform: 'courier',
    build: 'broad',
    stature: 'tall',
    skin: 'sienna',
    hair: 'short',
    iris: 'amber',
    glasses: 'square',
    enamel: 'pearl',
    whiskers: 'beard',
    shirt: 'blue',
    details: 'beauty',
    face: 'round',
    eyes: 'soft',
    ears: 'large',
    mouth: 'full',
    nose: 'small',
    brows: 'arch',
  })
  const features = ['face', 'eyes', 'ears', 'mouth', 'nose', 'brows']
  for (const draw of [0, 0.999]) {
    const mixed = mixedFace(original, () => draw)
    assert.deepEqual(readAppearance(mixed), mixed)
    for (const [part, value] of Object.entries(original)) {
      if (features.includes(part)) assert.notEqual(mixed[part], value)
      else assert.equal(mixed[part], value)
    }
  }
})

test('the face controls group details with the face and eye color with the eyes', () => {
  const parts = (group) => appearancePartKeys.filter((part) => groupFor(part) === group).sort()
  assert.deepEqual(parts('#face-shape'), ['details', 'ears', 'face', 'mouth', 'nose'])
  assert.deepEqual(parts('#eye-parts'), ['brows', 'eyes', 'iris'])
  assert.deepEqual(parts('#build-parts'), ['build', 'stature'])
})

test('stepping from each returning player’s default changes the visible feature and wraps back to default', () => {
  for (const base of [0, 1]) {
    const defaults = mirrorDefaults(base)
    assert.equal(defaults.iris, base ? 'moss' : 'sea')
    for (const key of ['eyes', 'brows', 'face', 'ears', 'nose', 'mouth']) {
      const first = nextFeature(key, 'default', defaults[key], 1)
      assert.notEqual(first, 'default')
      assert.notEqual(first, defaults[key])
      assert.equal(nextFeature(key, first, defaults[key], -1), 'default')
    }
  }
})
