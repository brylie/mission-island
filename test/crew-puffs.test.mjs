import assert from 'node:assert/strict'
import test from 'node:test'

test('puffs sample coil relief once but give each fitting its own buffers and pigment', async (t) => {
  // Use a distinct module URL so earlier fittings cannot warm this test's shell cache.
  const { cloud } = await import('../src/assets/brushed.ts?crew-puffs-test')
  const relief = t.mock.method(Math, 'exp')
  const casters = []
  const factory = {
    shadows: { addShadowCaster: (mesh) => casters.push(mesh) },
    surface(name, positions, indices, pigment, parent) {
      return {
        positions,
        indices,
        pigment,
        parent,
        setVerticesData(kind, data) { this[kind] = data },
      }
    },
  }
  const left = cloud(factory, { side: -1 }, '#50382f')
  const samples = relief.mock.callCount()
  assert.ok(samples > 0)
  const right = cloud(factory, { side: 1 }, '#50382f')
  const refit = cloud(factory, { side: -1 }, '#ffe4a0')
  assert.equal(relief.mock.callCount(), samples)
  assert.deepEqual(casters, [left, right, refit])
  assert.notEqual(left.parent, right.parent)
  assert.equal(left.pigment, '#50382f')
  assert.equal(refit.pigment, '#ffe4a0')
  for (const key of ['positions', 'indices', 'color']) {
    assert.ok(left[key].length)
    assert.notEqual(left[key], right[key])
    assert.notEqual(left[key], refit[key])
    assert.deepEqual(left[key], refit[key])
  }
})
