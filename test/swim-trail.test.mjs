import assert from 'node:assert/strict'
import test from 'node:test'
import { swimTrail } from '../src/interactive-shaders/swim-trail.ts'
import { contactDuration, treadsPerWalker } from '../src/foot-contact.ts'

const player = (x) => ({ swimming: true, x, z: 2, heading: 1 })

test('each swimmer leaves the same world-space stroke positions at different sampling rates', () => {
  function swim(hz, id) {
    const trail = swimTrail(id)
    const points = new Map()
    for (let i = 0; i <= 8 * hz; i++) {
      const t = i / hz
      const pose = player(3 * t)
      const marks = trail(t, pose, 7)
      assert.ok(marks.length <= treadsPerWalker)
      const count = marks.length
      assert.equal(trail(t, pose, 7).length, count)
      for (const mark of marks) {
        assert.equal(mark.wet, 7)
        assert.ok(mark.age >= 0 && mark.age < contactDuration)
        assert.ok(Math.abs(mark.x - 3 * (t - mark.age)) < 1e-8)
        if (!points.has(mark)) points.set(mark, mark.x.toFixed(5))
        assert.equal(mark.x.toFixed(5), points.get(mark))
      }
    }
    return [...points.values()]
  }
  for (const id of [0, 1]) {
    const reference = swim(60, id)
    assert.equal(reference.length, 10)
    assert.deepEqual(swim(7, id), reference)
    assert.deepEqual(swim(30, id), reference)
  }
})

test('old ripples stay put through a turn, dive or exit and cannot bridge a jump or clock reset', () => {
  const trail = swimTrail(0)
  trail(0, player(0), 0)
  const [stamp] = trail(0.5, player(1), 0)
  const start = stamp.x
  trail(0.8, player(0), 0)
  assert.equal(trail(1.1, player(90), 4).length, 1)
  assert.equal(stamp.x, start)
  assert.equal(stamp.wet, 0)
  for (let t = 1.2; t < 4; t += 0.1) {
    const marks = trail(t, { ...player(90), under: 1 }, 4)
    if (t > 1.8) assert.equal(marks.length, 0)
  }
  trail(4, player(1), 0)
  assert.equal(trail(4.3, { ...player(1), swimming: false }, 0).length, 0)
  assert.equal(trail(7, player(1), 0).length, 0)
  assert.equal(trail(0, undefined, 0).length, 0)
})
